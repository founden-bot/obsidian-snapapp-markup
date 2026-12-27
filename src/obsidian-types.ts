/**
 * Minimal ambient type declarations for the Obsidian plugin API so apps/app/obsidian
 * bundles cleanly with zero third-party devDependencies.
 */
declare module "obsidian" {
  export interface RequestUrlParam {
    url: string;
    method?: string;
    contentType?: string;
    body?: string | ArrayBuffer;
    headers?: Record<string, string>;
    throw?: boolean;
  }

  export interface RequestUrlResponse {
    status: number;
    headers: Record<string, string>;
    text: string;
    json: unknown;
    arrayBuffer: ArrayBuffer;
  }

  export function requestUrl(request: RequestUrlParam | string): Promise<RequestUrlResponse>;

  export class TAbstractFile {
    path: string;
    name: string;
    parent: TFolder | null;
  }

  export class TFolder extends TAbstractFile {
    children: TAbstractFile[];
  }

  export class TFile extends TAbstractFile {
    basename: string;
    extension: string;
    stat: { ctime: number; mtime: number; size: number };
  }

  export interface Vault {
    readBinary(file: TFile): Promise<ArrayBuffer>;
    modifyBinary(file: TFile, data: ArrayBuffer): Promise<void>;
    createBinary(path: string, data: ArrayBuffer): Promise<TFile>;
    getAbstractFileByPath(path: string): TAbstractFile | null;
  }

  export interface FileManager {
    getAvailablePathForAttachment(filename: string, sourcePath?: string): Promise<string>;
    generateMarkdownLink(file: TFile, sourcePath: string, subpath?: string, alias?: string): string;
  }

  export interface MetadataCache {
    getFirstLinkpathDest(linkpath: string, sourcePath: string): TFile | null;
  }

  export interface Editor {
    getSelection(): string;
    getLine(line: number): string;
    getCursor(): { line: number; ch: number };
    replaceSelection(replacement: string): void;
  }

  export interface MarkdownView {
    editor: Editor;
    file: TFile | null;
  }

  export interface Workspace {
    on(name: "file-menu", callback: (menu: Menu, file: TAbstractFile, source: string) => void): unknown;
    getActiveFile(): TFile | null;
    getActiveViewOfType<T>(type: new (...args: never[]) => T): T | null;
  }

  export interface MenuItem {
    setTitle(title: string): this;
    setIcon(icon: string): this;
    onClick(cb: () => void): this;
  }

  export interface Menu {
    addItem(cb: (item: MenuItem) => void): this;
  }

  export interface App {
    vault: Vault;
    fileManager: FileManager;
    metadataCache: MetadataCache;
    workspace: Workspace;
  }

  export class Notice {
    constructor(message: string, timeout?: number);
  }

  export class Modal {
    app: App;
    containerEl: HTMLElement;
    modalEl: HTMLElement;
    titleEl: HTMLElement;
    contentEl: HTMLElement;
    constructor(app: App);
    open(): void;
    close(): void;
    onOpen(): void;
    onClose(): void;
  }

  export class Setting {
    settingEl: HTMLElement;
    constructor(containerEl: HTMLElement);
    setName(name: string): this;
    setDesc(desc: string): this;
    setHeading(): this;
    addDropdown(cb: (dropdown: { addOption(v: string, l: string): unknown; setValue(v: string): unknown; onChange(fn: (v: string) => void): unknown }) => void): this;
    addText(cb: (text: { setPlaceholder(v: string): unknown; setValue(v: string): unknown; onChange(fn: (v: string) => void): unknown }) => void): this;
    addButton(cb: (btn: { setButtonText(t: string): unknown; setCta(): unknown; onClick(fn: () => void): unknown }) => void): this;
  }

  export class PluginSettingTab {
    app: App;
    plugin: Plugin;
    containerEl: HTMLElement;
    constructor(app: App, plugin: Plugin);
    display(): void;
    hide(): void;
  }

  export class Plugin {
    app: App;
    manifest: { id: string; name: string; version: string };
    loadData(): Promise<unknown>;
    saveData(data: unknown): Promise<void>;
    addCommand(command: {
      id: string;
      name: string;
      callback?: () => void;
      editorCallback?: (editor: Editor, view: MarkdownView) => void;
    }): void;
    addRibbonIcon(icon: string, title: string, callback: (evt: MouseEvent) => void): HTMLElement;
    addSettingTab(settingTab: PluginSettingTab): void;
    registerEvent(eventRef: unknown): void;
    onload(): void | Promise<void>;
    onunload(): void;
  }
}
