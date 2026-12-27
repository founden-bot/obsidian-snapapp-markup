/**
 * SnapApp Markup for Obsidian
 *
 * Powered by SnapApp Annotate (apps/app/annotate/src): 100% local in-vault screenshot
 * annotation, numbered 1-2-3 steps, arrows, notes, spotlight, crop, and pixel-destroying
 * Safe Redact (solid blackout or synthetic pixel replacement with zero unredacted _originals).
 */
import {
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  type App,
  type Editor,
  type MarkdownView,
  type TAbstractFile,
} from "obsidian";
import { createAnnotator, type Annotator } from "snapapp-annotate";
import {
  DEFAULT_FREE_LIMIT,
  fetchAccountState,
  fingerprintBlob,
  formatPricesLine,
  getUsedCount,
  normalizeSettings,
  recordMonthlyExport,
  type AccountState,
  type PluginSettings,
} from "./account";
import { createSampleScreenshot } from "./sample";

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);

function isImageFile(file: TAbstractFile | null): file is TFile {
  return Boolean(file && file instanceof TFile && IMAGE_EXTENSIONS.has(file.extension.toLowerCase()));
}

function mimeForExt(ext: string): string {
  const lower = ext.toLowerCase();
  if (lower === "jpg" || lower === "jpeg") return "image/jpeg";
  if (lower === "webp") return "image/webp";
  return "image/png";
}

function detectTheme(): "dark" | "light" {
  if (typeof document !== "undefined" && document.body.classList.contains("theme-light")) {
    return "light";
  }
  if (typeof document !== "undefined" && document.body.classList.contains("theme-dark")) {
    return "dark";
  }
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function extractImageLinkFromLine(line: string): string | null {
  const wiki = line.match(/!\[\[([^|\]]+\.(?:png|jpe?g|webp))(?:\|[^\]]*)?\]\]/i);
  if (wiki) return wiki[1];
  const md = line.match(/!\[[^\]]*\]\(([^)]+\.(?:png|jpe?g|webp))\)/i);
  if (md) return decodeURIComponent(md[1]);
  return null;
}

class SnapAppAnnotateModal extends Modal {
  private plugin: SnapAppMarkupPlugin;
  private sourceFile: TFile | null;
  private initialBlob: Blob | null;
  private initialLabel: string;
  private activeEditor: Editor | null;
  private activeSourcePath: string;

  private editor: Annotator | null = null;
  private currentFingerprint = "";
  private account: AccountState | null = null;

  private planPill!: HTMLSpanElement;
  private statusEl!: HTMLDivElement;
  private dropZone!: HTMLDivElement;
  private editorWrap!: HTMLDivElement;
  private editorHost!: HTMLDivElement;
  private upgradeCard!: HTMLDivElement;
  private upgradeTitle!: HTMLHeadingElement;
  private upgradeCopy!: HTMLParagraphElement;
  private upgradePrice!: HTMLParagraphElement;
  private codeRow!: HTMLDivElement;
  private codeEl!: HTMLElement;
  private btnSaveNew!: HTMLButtonElement;
  private btnReplace!: HTMLButtonElement;
  private btnCopy!: HTMLButtonElement;
  private pasteHandler: ((e: ClipboardEvent) => void) | null = null;

  constructor(
    app: App,
    plugin: SnapAppMarkupPlugin,
    opts: {
      sourceFile?: TFile | null;
      initialBlob?: Blob | null;
      initialLabel?: string;
      activeEditor?: Editor | null;
      activeSourcePath?: string;
    } = {},
  ) {
    super(app);
    this.plugin = plugin;
    this.sourceFile = opts.sourceFile ?? null;
    this.initialBlob = opts.initialBlob ?? null;
    this.initialLabel = opts.initialLabel ?? "";
    this.activeEditor = opts.activeEditor ?? null;
    this.activeSourcePath = opts.activeSourcePath ?? "";
  }

  onOpen(): void {
    this.modalEl.addClass("snapapp-markup-modal");
    const { contentEl } = this;
    contentEl.empty();

    // Header
    const header = contentEl.createDiv({ cls: "snapapp-header" });
    const titleWrap = header.createDiv({ cls: "snapapp-title-wrap" });
    titleWrap.createEl("h2", { text: "SnapApp Markup", cls: "snapapp-title" });
    this.planPill = titleWrap.createSpan({ cls: "snapapp-pill", text: "Loading..." });

    const headerActions = header.createDiv({ cls: "snapapp-header-actions" });
    const btnUpload = headerActions.createEl("button", { text: "Choose image", cls: "snapapp-btn" });
    const btnSample = headerActions.createEl("button", { text: "Try sample", cls: "snapapp-btn" });
    const btnProToggle = headerActions.createEl("button", { text: "Pro", cls: "snapapp-btn" });

    const fileInput = contentEl.createEl("input", { type: "file", cls: "snapapp-hidden-input" });
    fileInput.accept = "image/png,image/jpeg,image/webp";

    this.statusEl = contentEl.createDiv({ cls: "snapapp-status is-hidden" });

    // Empty / drop state
    this.dropZone = contentEl.createDiv({ cls: "snapapp-dropzone" });
    this.dropZone.createEl("p", {
      text: "Paste a screenshot (Cmd+V / Ctrl+V), drop a PNG/JPEG/WebP, or click to choose a file.",
      cls: "snapapp-drop-primary",
    });
    this.dropZone.createEl("p", {
      text: "100% local inside your vault. Zero uploads, zero _originals leak folders, metadata-free PNG export.",
      cls: "snapapp-drop-sub",
    });

    // Editor mount
    this.editorWrap = contentEl.createDiv({ cls: "snapapp-editor-wrap is-hidden" });
    this.editorHost = this.editorWrap.createDiv({ cls: "snapapp-editor-host" });

    // Footer action bar
    const footer = this.editorWrap.createDiv({ cls: "snapapp-footer" });
    this.btnSaveNew = footer.createEl("button", {
      text: this.activeEditor ? "Save to Vault & Embed" : "Save new PNG to Vault",
      cls: "snapapp-btn mod-cta",
    });
    this.btnReplace = footer.createEl("button", {
      text: "Replace original in place",
      cls: "snapapp-btn",
    });
    if (!this.sourceFile) this.btnReplace.addClass("is-hidden");
    this.btnCopy = footer.createEl("button", { text: "Copy PNG", cls: "snapapp-btn" });

    // Optional Pro upgrade card
    this.upgradeCard = contentEl.createDiv({ cls: "snapapp-upgrade is-hidden" });
    this.upgradeTitle = this.upgradeCard.createEl("h3", {
      text: "Unlock unlimited images with SnapApp Pro",
      cls: "snapapp-upgrade-title",
    });
    this.upgradeCopy = this.upgradeCard.createEl("p", {
      text: `You get ${DEFAULT_FREE_LIMIT} marked-up images per month free with every tool and zero watermarks. One SnapApp Pro license unlocks unlimited images in Obsidian, the native Mac app, Webflow, Framer, Adobe Express, Canva, Windows, and browser extensions.`,
      cls: "snapapp-upgrade-copy",
    });
    this.upgradePrice = this.upgradeCard.createEl("p", {
      text: "SnapApp Pro: $1.99/mo, $9.99/yr, or $19.99 once USD.",
      cls: "snapapp-upgrade-price",
    });
    this.codeRow = this.upgradeCard.createDiv({ cls: "snapapp-code-row is-hidden" });
    this.codeRow.createSpan({ text: "Confirmation code: " });
    this.codeEl = this.codeRow.createEl("strong", { cls: "snapapp-code" });
    const upgradeBtns = this.upgradeCard.createDiv({ cls: "snapapp-upgrade-actions" });
    const btnGetPro = upgradeBtns.createEl("button", { text: "Get SnapApp Pro", cls: "snapapp-btn mod-cta" });
    const btnCheckPro = upgradeBtns.createEl("button", { text: "Check Pro status", cls: "snapapp-btn" });

    // Wire events
    btnUpload.addEventListener("click", () => fileInput.click());
    this.dropZone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const f = fileInput.files?.[0];
      if (f) void this.loadBlob(f, f.name);
      fileInput.value = "";
    });

    this.dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      this.dropZone.addClass("is-over");
    });
    this.dropZone.addEventListener("dragleave", () => this.dropZone.removeClass("is-over"));
    this.dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      this.dropZone.removeClass("is-over");
      const f = Array.from(e.dataTransfer?.files ?? []).find((item) => item.type.startsWith("image/"));
      if (f) void this.loadBlob(f, f.name);
      else this.showStatus("Drop a PNG, JPEG, or WebP screenshot.", "err");
    });

    this.pasteHandler = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            void this.loadBlob(f, "pasted screenshot");
            break;
          }
        }
      }
    };
    window.addEventListener("paste", this.pasteHandler);

    btnSample.addEventListener("click", async () => {
      btnSample.disabled = true;
      try {
        const blob = await createSampleScreenshot();
        await this.loadBlob(blob, "sample billing screenshot");
      } finally {
        btnSample.disabled = false;
      }
    });

    btnProToggle.addEventListener("click", () => {
      this.upgradeCard.toggleClass("is-hidden", !this.upgradeCard.hasClass("is-hidden"));
    });

    btnGetPro.addEventListener("click", () => {
      const url = this.account?.buy || "https://snapapp.im/pricing#buy";
      window.open(url, "_blank", "noopener,noreferrer");
    });

    btnCheckPro.addEventListener("click", async () => {
      btnCheckPro.disabled = true;
      try {
        this.account = await fetchAccountState(this.plugin.settings, false);
        await this.plugin.saveSettings();
        this.renderAccount();
        this.showStatus(
          this.account.pro
            ? "SnapApp Pro is active. Unlimited vault images unlocked."
            : "Pro is not active on this vault yet.",
          this.account.pro ? "ok" : "info",
        );
      } finally {
        btnCheckPro.disabled = false;
      }
    });

    this.btnSaveNew.addEventListener("click", () => void this.handleExport("new"));
    this.btnReplace.addEventListener("click", () => void this.handleExport("replace"));
    this.btnCopy.addEventListener("click", () => void this.handleExport("copy"));

    void this.bootstrap();
  }

  onClose(): void {
    if (this.pasteHandler) {
      window.removeEventListener("paste", this.pasteHandler);
      this.pasteHandler = null;
    }
    if (this.editor) {
      this.editor.destroy();
      this.editor = null;
    }
    this.contentEl.empty();
  }

  private async bootstrap(): Promise<void> {
    this.account = await fetchAccountState(this.plugin.settings, false);
    await this.plugin.saveSettings();
    this.renderAccount();

    if (this.sourceFile) {
      try {
        const buf = await this.app.vault.readBinary(this.sourceFile);
        const blob = new Blob([buf], { type: mimeForExt(this.sourceFile.extension) });
        await this.loadBlob(blob, this.sourceFile.name);
      } catch {
        this.showStatus("Could not read that vault image.", "err");
      }
    } else if (this.initialBlob) {
      await this.loadBlob(this.initialBlob, this.initialLabel || "clipboard screenshot");
    }
  }

  private showStatus(text: string, tone: "info" | "ok" | "err" = "info"): void {
    this.statusEl.textContent = text;
    this.statusEl.removeClass("is-hidden", "is-ok", "is-err");
    if (tone === "ok") this.statusEl.addClass("is-ok");
    if (tone === "err") this.statusEl.addClass("is-err");
  }

  private renderAccount(): void {
    if (!this.account) return;
    const remaining = Math.max(0, this.account.limit - this.account.used);
    if (this.account.pro) {
      this.planPill.textContent = "Pro active";
      this.planPill.addClass("is-pro");
      this.upgradeCard.addClass("is-hidden");
    } else {
      this.planPill.textContent = `${remaining} of ${this.account.limit} free left`;
      this.planPill.removeClass("is-pro");
      this.upgradePrice.textContent = formatPricesLine(this.account.prices);
      if (this.account.code) {
        this.codeEl.textContent = this.account.code;
        this.codeRow.removeClass("is-hidden");
      } else {
        this.codeRow.addClass("is-hidden");
      }
      if (remaining === 0) {
        this.upgradeTitle.textContent = `You used all ${this.account.limit} free images this month`;
        this.upgradeCopy.textContent =
          "Your monthly free count resets on the 1st. Upgrade to SnapApp Pro for unlimited local markup & Safe Redact across Obsidian, Mac, Webflow, Framer, and browser extensions.";
        this.upgradeCard.removeClass("is-hidden");
      }
    }
  }

  private canExportNow(): boolean {
    if (!this.account || this.account.pro) return true;
    if (this.account.used < this.account.limit) return true;
    this.upgradeCard.removeClass("is-hidden");
    this.showStatus(
      `Free monthly limit reached (${this.account.limit} images). Upgrade to SnapApp Pro for unlimited exports.`,
      "err",
    );
    return false;
  }

  private async loadBlob(blob: Blob, label: string): Promise<void> {
    if (this.editor) {
      this.editor.destroy();
      this.editor = null;
    }
    this.dropZone.addClass("is-hidden");
    this.editorWrap.removeClass("is-hidden");
    this.btnReplace.toggleClass("is-hidden", !this.sourceFile);

    const url = URL.createObjectURL(blob);
    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth || 1280, h: img.naturalHeight || 760 });
      img.onerror = () => resolve({ w: 1280, h: 760 });
      img.src = url;
    });
    URL.revokeObjectURL(url);

    this.currentFingerprint = fingerprintBlob(dims.w, dims.h, blob.size);

    this.editor = createAnnotator(this.editorHost, blob, {
      theme: detectTheme(),
      tools: ["step", "arrow", "box", "ellipse", "pen", "highlight", "text", "redact", "spotlight", "crop"],
      tool: "step",
      redactStyle: this.plugin.settings.defaultRedactStyle,
      doneButton: false,
      cancelButton: false,
      output: { type: "image/png" },
      onError: (err) => this.showStatus(err.message || "Could not load image.", "err"),
    });

    this.showStatus(
      `Loaded ${label} (${dims.w}x${dims.h}). Draw callouts or Safe Redact, then save to your vault.`,
      "info",
    );
  }

  private async markExported(): Promise<void> {
    if (this.currentFingerprint) {
      recordMonthlyExport(this.plugin.settings, this.currentFingerprint);
      await this.plugin.saveSettings();
    }
    this.account = await fetchAccountState(this.plugin.settings, true);
    await this.plugin.saveSettings();
    this.renderAccount();
  }

  private async handleExport(mode: "new" | "replace" | "copy"): Promise<void> {
    if (!this.editor) return;
    if (!this.canExportNow()) return;

    this.btnSaveNew.disabled = true;
    this.btnReplace.disabled = true;
    this.btnCopy.disabled = true;

    try {
      const blob = await this.editor.toBlob({ type: "image/png" });
      if (mode === "copy") {
        if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          await this.markExported();
          new Notice("Copied clean annotated PNG to clipboard.");
          this.showStatus("Copied clean annotated PNG to clipboard.", "ok");
        } else {
          this.showStatus("Clipboard image copy is unavailable here. Save to Vault instead.", "err");
        }
        return;
      }

      const arrayBuffer = await blob.arrayBuffer();

      if (mode === "replace" && this.sourceFile) {
        await this.app.vault.modifyBinary(this.sourceFile, arrayBuffer);
        await this.markExported();
        new Notice(`Replaced ${this.sourceFile.name} with clean redacted PNG.`);
        this.showStatus(`Replaced ${this.sourceFile.name} in place (zero unredacted copy kept).`, "ok");
        return;
      }

      const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const prefix = this.plugin.settings.filenamePrefix || "snapapp-markup";
      const desiredName = this.sourceFile
        ? `${this.sourceFile.basename}-annotated.png`
        : `${prefix}-${stamp}.png`;
      const targetPath = await this.app.fileManager.getAvailablePathForAttachment(
        desiredName,
        this.activeSourcePath,
      );
      const created = await this.app.vault.createBinary(targetPath, arrayBuffer);
      if (this.activeEditor) {
        const link = this.app.fileManager.generateMarkdownLink(created, this.activeSourcePath);
        const embed = link.startsWith("!") ? link : `!${link}`;
        this.activeEditor.replaceSelection(`${embed}\n`);
      }
      await this.markExported();
      const msg = this.activeEditor
        ? `Saved ${created.name} to vault and embedded in note.`
        : `Saved ${created.name} to vault.`;
      new Notice(msg);
      this.showStatus(msg, "ok");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save image.";
      this.showStatus(msg, "err");
    } finally {
      this.btnSaveNew.disabled = false;
      this.btnReplace.disabled = false;
      this.btnCopy.disabled = false;
    }
  }
}

class SnapAppSettingTab extends PluginSettingTab {
  plugin: SnapAppMarkupPlugin;

  constructor(app: App, plugin: SnapAppMarkupPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setName("Annotation & redaction defaults").setHeading();

    new Setting(containerEl)
      .setName("Default Safe Redact style")
      .setDesc("Choose solid blackout (flat fill) or synthetic pixel-destroyed mosaic. Neither can be reversed.")
      .addDropdown((dropdown) => {
        dropdown.addOption("solid", "Solid blackout");
        dropdown.addOption("pixelate", "Safe Mosaic (pixel-destroyed)");
        dropdown.setValue(this.plugin.settings.defaultRedactStyle);
        dropdown.onChange(async (value) => {
          this.plugin.settings.defaultRedactStyle = value === "pixelate" ? "pixelate" : "solid";
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Annotated image filename prefix")
      .setDesc("Prefix for new screenshots saved from your clipboard into your attachment folder.")
      .addText((text) => {
        text.setPlaceholder("snapapp-markup");
        text.setValue(this.plugin.settings.filenamePrefix);
        text.onChange(async (value) => {
          this.plugin.settings.filenamePrefix =
            value.trim().replace(/[^a-zA-Z0-9_-]/g, "-") || "snapapp-markup";
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl).setName("Free tier & optional SnapApp Pro").setHeading();

    const used = getUsedCount(this.plugin.settings);
    const statusText = this.plugin.settings.proCached
      ? "SnapApp Pro is active on this vault (unlimited local exports)."
      : `Used ${used} of ${DEFAULT_FREE_LIMIT} free images this month. Zero watermarks, zero image uploads. Optional SnapApp Pro unlocks unlimited exports across Obsidian, Mac, Webflow, Framer, Adobe Express, Canva, Windows, and browser extensions.`;

    new Setting(containerEl)
      .setName("License status")
      .setDesc(statusText)
      .addButton((btn) => {
        btn.setButtonText("Check Pro status");
        btn.onClick(async () => {
          const state = await fetchAccountState(this.plugin.settings, false);
          await this.plugin.saveSettings();
          new Notice(state.pro ? "SnapApp Pro is active." : `${Math.max(0, state.limit - state.used)} of ${state.limit} free images left this month.`);
          this.display();
        });
      })
      .addButton((btn) => {
        btn.setButtonText("Get SnapApp Pro");
        btn.setCta();
        btn.onClick(async () => {
          const state = await fetchAccountState(this.plugin.settings, false);
          window.open(state.buy || "https://snapapp.im/pricing#buy", "_blank", "noopener,noreferrer");
        });
      });
  }
}

export default class SnapAppMarkupPlugin extends Plugin {
  settings: PluginSettings = normalizeSettings(null);

  async onload(): Promise<void> {
    this.settings = normalizeSettings(await this.loadData());

    this.addRibbonIcon("highlighter", "SnapApp Markup: Annotate & Safe Redact screenshot", () => {
      void this.openFromClipboardOrEmpty();
    });

    this.addCommand({
      id: "paste-and-markup-screenshot",
      name: "Paste & mark up screenshot from clipboard",
      callback: () => {
        void this.openFromClipboardOrEmpty();
      },
    });

    this.addCommand({
      id: "markup-image-in-active-note",
      name: "Mark up embedded image at cursor",
      editorCallback: (editor: Editor, view: MarkdownView) => {
        const sourcePath = view.file?.path ?? "";
        const cursorLine = editor.getLine(editor.getCursor().line);
        const link = extractImageLinkFromLine(cursorLine);
        if (link) {
          const target = this.app.metadataCache.getFirstLinkpathDest(link, sourcePath);
          if (isImageFile(target)) {
            new SnapAppAnnotateModal(this.app, this, {
              sourceFile: target,
              activeEditor: editor,
              activeSourcePath: sourcePath,
            }).open();
            return;
          }
        }
        new SnapAppAnnotateModal(this.app, this, {
          activeEditor: editor,
          activeSourcePath: sourcePath,
        }).open();
      },
    });

    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!isImageFile(file)) return;
        menu.addItem((item) => {
          item
            .setTitle("Mark up & Safe Redact with SnapApp")
            .setIcon("highlighter")
            .onClick(() => {
              new SnapAppAnnotateModal(this.app, this, {
                sourceFile: file,
                activeSourcePath: this.app.workspace.getActiveFile()?.path ?? "",
              }).open();
            });
        });
      }),
    );

    this.addSettingTab(new SnapAppSettingTab(this.app, this));
  }

  onunload(): void {
    // Cleanly unloaded; modals close and destroy their annotator instances on close.
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private async openFromClipboardOrEmpty(): Promise<void> {
    const activeFile = this.app.workspace.getActiveFile();
    let initialBlob: Blob | null = null;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.read === "function") {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith("image/"));
          if (imgType) {
            initialBlob = await item.getType(imgType);
            break;
          }
        }
      }
    } catch {
      // Clipboard read permission declined or empty; modal lets user paste with Cmd+V or choose a file.
    }

    new SnapAppAnnotateModal(this.app, this, {
      initialBlob,
      initialLabel: initialBlob ? "clipboard screenshot" : "",
      activeSourcePath: activeFile?.path ?? "",
    }).open();
  }
}
