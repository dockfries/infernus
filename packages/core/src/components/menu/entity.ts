import * as w from "core/wrapper/native";

import type { Player } from "../player";
import { InvalidEnum, LimitsEnum } from "../../enums";
import { menuPool } from "core/utils/pools";
import { INTERNAL_FLAGS } from "core/components/gamemode/event";
import { IMenu } from "core/interfaces";
import {
  CreateMenu,
  AddMenuItem,
  GetMenuItem,
  GetMenuColumnHeader,
  SetMenuColumnHeader,
} from "core/utils/helper";
import { MenuException } from "core/exceptions";

export class Menu {
  private sourceInfo: IMenu | null = null;
  private _id: number = InvalidEnum.MENU;

  get id() {
    return this._id;
  }

  /**
   * @throws {MenuException} When constructed with an invalid id.
   */
  constructor(menuOrId: IMenu | number) {
    if (typeof menuOrId === "number") {
      if (menuOrId === InvalidEnum.MENU) {
        throw new MenuException("Invalid id");
      }

      this._id = menuOrId;
      const pickup = Menu.getInstance(this._id);
      if (pickup) return pickup;
      menuPool.set(this.id, this);
    } else {
      this.sourceInfo = menuOrId;
    }
  }

  /**
   * @throws {MenuException} When `create()` is called twice or without source info, or the native creation fails.
   */
  create(): this {
    if (!this.sourceInfo) {
      throw new MenuException("Cannot create with only id");
    }
    if (this._id !== InvalidEnum.MENU) {
      throw new MenuException("Cannot be created twice");
    }
    const { title, columns, x, y, colWidth, charset = "ISO-8859-1" } = this.sourceInfo!;
    const [col1Width, col2Width] = colWidth;
    this._id = Menu.__inject__.create(title, columns, x, y, col1Width, col2Width, charset);
    if (this.id === InvalidEnum.MENU || Menu.getInstances().length === LimitsEnum.MAX_MENUS) {
      throw new MenuException("Cannot create menu");
    }
    menuPool.set(this._id, this);
    return this;
  }

  /**
   * @throws {MenuException} When called before `create`().
   */
  destroy(): this {
    if (this._id === InvalidEnum.MENU) throw new MenuException("Cannot destroy before create");
    if (!INTERNAL_FLAGS.skip) {
      Menu.__inject__.destroy(this.id);
    }
    menuPool.delete(this._id);
    this._id = InvalidEnum.MENU;
    return this;
  }

  /**
   * @throws {MenuException} When `column` is not 0 or 1.
   */
  addItem(column: number, title: string): this {
    if (this._id === InvalidEnum.MENU) throw new MenuException("Cannot addItem before create");
    if (column !== 0 && column !== 1) throw new MenuException("Wrong number of columns");
    Menu.__inject__.addItem(this.id, column, title, this.sourceInfo?.charset || "ISO-8859-1");
    return this;
  }

  /**
   * @throws {MenuException} When `column` is not 0 or 1.
   */
  setColumnHeader(column: number, header: string): this {
    if (this._id === InvalidEnum.MENU)
      throw new MenuException("Cannot setColumnHeader before create");
    if (column !== 0 && column !== 1) throw new MenuException("Wrong number of columns");
    Menu.__inject__.setColumnHeader(
      this.id,
      column,
      header,
      this.sourceInfo?.charset || "ISO-8859-1",
    );
    return this;
  }

  /**
   * @throws {MenuException} When called before `create`().
   */
  disable(): this {
    if (this._id === InvalidEnum.MENU) throw new MenuException("Cannot disable menu before create");
    Menu.__inject__.disable(this.id);
    return this;
  }

  /**
   * @throws {MenuException} When called before `create`().
   */
  disableRow(row: number) {
    if (this._id === InvalidEnum.MENU) throw new MenuException("Cannot disable row before create");
    return Menu.__inject__.disableRow(this.id, row);
  }

  isValid(): boolean {
    if (INTERNAL_FLAGS.skip && this.id !== InvalidEnum.MENU) return true;
    return Menu.isValid(this.id);
  }

  /**
   * @throws {MenuException} When called before `create`().
   */
  showForPlayer(player: Player): boolean {
    if (this._id === InvalidEnum.MENU) throw new MenuException("Cannot show menu before create");
    return Menu.__inject__.showForPlayer(this.id, player.id);
  }

  /**
   * @throws {MenuException} When called before `create`().
   */
  hideForPlayer(player: Player): boolean {
    if (this._id === InvalidEnum.MENU) throw new MenuException("Cannot hide menu before create");
    return Menu.__inject__.hideForPlayer(this.id, player.id);
  }

  isDisabled(): boolean {
    if (this._id === InvalidEnum.MENU) return false;
    return Menu.__inject__.isDisabled(this.id);
  }

  isRowDisabled(row: number): boolean {
    if (this._id === InvalidEnum.MENU) return false;
    return Menu.__inject__.isRowDisabled(this.id, row);
  }

  getItems(column: number): number {
    if (this._id === InvalidEnum.MENU) return 0;
    return Menu.__inject__.getItems(this.id, column);
  }

  getColumns(): number {
    if (this._id === InvalidEnum.MENU) return 0;
    return Menu.__inject__.getColumns(this.id);
  }

  getPos() {
    return Menu.__inject__.getPos(this.id);
  }

  getColumnWidth() {
    return Menu.__inject__.getColumnWidth(this.id);
  }

  /**
   * @throws {MenuException} When called before `create`().
   */
  getColumnHeader(column: number) {
    if (this._id === InvalidEnum.MENU)
      throw new MenuException("Cannot get column header before create");
    return Menu.__inject__.getColumnHeader(
      this.id,
      column,
      this.sourceInfo?.charset || "ISO-8859-1",
    );
  }

  /**
   * @throws {MenuException} When `item` is outside the valid range of items for `column`.
   */
  getItem(column: number, item: number) {
    if (this._id === InvalidEnum.MENU) throw new MenuException("Cannot get item before create");
    if (item < 0 || item > this.getItems(column) - 1)
      throw new MenuException("invalid getItem range");
    return Menu.__inject__.getItem(this.id, column, item, this.sourceInfo?.charset || "ISO-8859-1");
  }

  static isValid(menuId: number) {
    return Menu.__inject__.isValid(menuId);
  }

  static getInstance(id: number) {
    return menuPool.get(id);
  }

  static getInstances() {
    return [...menuPool.values()];
  }

  static getInstanceByPlayer(player: Player) {
    return this.getInstance(w.GetPlayerMenu(player.id));
  }

  static __inject__ = {
    create: CreateMenu,
    destroy: w.DestroyMenu,
    addItem: AddMenuItem,
    setColumnHeader: SetMenuColumnHeader,
    disable: w.DisableMenu,
    disableRow: w.DisableMenuRow,
    isValid: w.IsValidMenu,
    showForPlayer: w.ShowMenuForPlayer,
    hideForPlayer: w.HideMenuForPlayer,
    isDisabled: w.IsMenuDisabled,
    isRowDisabled: w.IsMenuRowDisabled,
    getItems: w.GetMenuItems,
    getColumns: w.GetMenuColumns,
    getPos: w.GetMenuPos,
    getColumnWidth: w.GetMenuColumnWidth,
    getColumnHeader: GetMenuColumnHeader,
    getItem: GetMenuItem,
    getPlayerMenu: w.GetPlayerMenu,
  };
}
