import * as discord_js_1 from "discord.js";
import type { V2BuilderState } from "./state.js";
import type { ColorResolvable, ComponentsV2BuilderOptions, SeparatorSpacingResolvable, V2AttachmentOptions, V2FieldsOptions, V2FileOptions, V2GalleryInput, V2GalleryOptions, V2OverflowSectionOptions, V2QuoteOptions, V2SectionBlockOptions, V2SmartTextOptions, V2TextOptions } from "./types.js";
import type { OverflowMenuProxy } from "./overflow.js";
import type { V2FieldRow } from "./text.js";
export declare function setColor(builder: any, state: V2BuilderState, color: ColorResolvable): any;
export declare function setSpoiler(builder: any, state: V2BuilderState, spoiler?: boolean): any;
export declare function addContainer(builder: any, state: V2BuilderState, options?: ComponentsV2BuilderOptions): any;
export declare function outside(builder: any, state: V2BuilderState): any;
export declare function inside(builder: any, state: V2BuilderState, options?: ComponentsV2BuilderOptions & {
    new?: boolean;
    newContainer?: boolean;
}): any;
export declare function addText(builder: any, state: V2BuilderState, content: string | discord_js_1.TextDisplayBuilder | Array<string | discord_js_1.TextDisplayBuilder | false | null | undefined>, options?: V2TextOptions): any;
export declare function addFields(builder: any, rows: Array<V2FieldRow | false | null | undefined>, options?: V2FieldsOptions): any;
export declare function addSectionBlock(builder: any, state: V2BuilderState, heading: string, rows: Array<V2FieldRow | false | null | undefined>, options?: V2SectionBlockOptions): any;
export declare function addQuote(builder: any, text: string, options?: V2QuoteOptions): any;
export declare function addSmartText(builder: any, state: V2BuilderState, text: string, options?: V2SmartTextOptions): any;
export declare function addSection(builder: any, state: V2BuilderState, texts: string | discord_js_1.TextDisplayBuilder | Array<string | discord_js_1.TextDisplayBuilder | false | null | undefined>, accessoryOrOptions?: any): any;
export declare function addOverflowSection(builder: any, state: V2BuilderState, texts: string | discord_js_1.TextDisplayBuilder | Array<string | discord_js_1.TextDisplayBuilder | false | null | undefined>, options?: V2OverflowSectionOptions): OverflowMenuProxy;
export declare function addCollapsible(builder: any, state: V2BuilderState, itemsOrCallbackOrBuilder?: any, options?: {
    id?: number;
}): any;
export declare function addGallery(builder: any, state: V2BuilderState, itemsOrUrl: V2GalleryInput, options?: V2GalleryOptions): any;
export declare function addAttachment(state: V2BuilderState, source: Buffer | Uint8Array | string | discord_js_1.AttachmentBuilder, options?: V2AttachmentOptions): void;
export declare function addFile(builder: any, state: V2BuilderState, source: Buffer | Uint8Array | string | discord_js_1.AttachmentBuilder | discord_js_1.FileBuilder, options?: V2FileOptions): any;
export declare function addSeparator(builder: any, state: V2BuilderState, spacing?: SeparatorSpacingResolvable | {
    spacing?: SeparatorSpacingResolvable;
    divider?: boolean;
}, divider?: boolean): any;
