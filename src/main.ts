export * from "discord.js";
export * from "./classes/Client.js";
export * from "./classes/Loader.js";
export * from "./classes/Context.js";
export * from "./classes/builders/CommandBuilder.js";
export * from "./classes/builders/EventBuilder.js";
export * from "./classes/builders/InteractionBuilder.js";
export * from "./classes/builders/GroupBuilder.js";
export * from "./classes/builders/ParamsBuilder.js";
export * from "./classes/builders/ComponentsV2Builder.js";
export * from "./classes/builders/components/overflow.js";
export * from "./classes/builders/components/collapsible.js";
export * from "./classes/builders/V2ModalBuilder.js";
export * from "./classes/builders/components/linter.js";
export * from "./classes/builders/components/text.js";
export * from "./classes/views/V2View.js";
export * from "./classes/views/V2Paginator.js";
export * from "./classes/views/V2Adaptive.js";
export * from "./classes/views/V2PersistentRouter.js";
export * from "./classes/HelpCommand.js";
export * from "./classes/Cooldowns.js";
export * as Errors from "./classes/Errors.js";
export * as Plugins from "./classes/Plugins.js";
export * as GraloniumUtils from "./classes/Utils.js";

// Explicit re-exports resolve ambiguities between discord.js and local helpers
export type { LocalizationMap } from "./classes/builders/CommandBuilder.js";
export type { ColorResolvable } from "./classes/builders/ComponentsV2Builder.js";
export type { V2FieldsOptions } from "./classes/builders/ComponentsV2Builder.js";
export {
  OverflowMenuProxy,
  V2OverflowMenuBuilder,
  V2OverflowMenuGroupBuilder,
  V2MenuActionItemBuilder,
  V2MenuActionItemStyle,
  CollapsibleProxy,
  V2CollapsibleBuilder,
  V2CollapsibleItemBuilder,
} from "./classes/builders/ComponentsV2Builder.js";

import * as overflowMod from "./classes/builders/components/overflow.js";

// Preserve native discord.js@14.29.0 exports while keeping runtime fallback on discord.js < 14.29.0
declare const exports: Record<string, unknown>;
if (!("OverflowMenuBuilder" in exports)) exports.OverflowMenuBuilder = overflowMod.V2OverflowMenuBuilder;
if (!("OverflowMenuGroupBuilder" in exports)) exports.OverflowMenuGroupBuilder = overflowMod.V2OverflowMenuGroupBuilder;
if (!("MenuActionItemBuilder" in exports)) exports.MenuActionItemBuilder = overflowMod.V2MenuActionItemBuilder;
if (!("MenuActionItemStyle" in exports)) exports.MenuActionItemStyle = overflowMod.V2MenuActionItemStyle;
