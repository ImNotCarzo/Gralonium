import type { ActionRowBuilder, AttachmentBuilder, BaseMessageOptions, ButtonBuilder, ButtonStyle, ChannelType, ContainerBuilder, FileBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, MessageMentionOptions, SectionBuilder, SeparatorBuilder, SeparatorSpacingSize, StringSelectMenuOptionBuilder, TextDisplayBuilder, ThumbnailBuilder } from "discord.js";
import type { EmojiInput, ThumbnailSizeInput } from "./helpers";
import type { OverflowMenuFallbackOptions, OverflowMenuProxy, V2OverflowMenuBuilder, V2OverflowMenuOptions } from "./overflow.js";
import type { V2FieldRow } from "./text";
export type ButtonStyleResolvable = "primary" | "secondary" | "success" | "danger" | "link" | "premium" | ButtonStyle | number;
export type ColorResolvable = string | number | [number, number, number] | null;
export type SeparatorSpacingResolvable = "small" | "large" | SeparatorSpacingSize;
export type V2SectionFieldRow = V2FieldRow;
export interface ComponentsV2BuilderOptions {
    color?: ColorResolvable;
    accentColor?: ColorResolvable;
    spoiler?: boolean;
    safeMentions?: boolean;
    disallowCollapsible?: boolean;
}
export interface V2TextOptions {
    ignoreEmpty?: boolean;
    maxLength?: number;
    joinWith?: string;
}
export interface V2FieldsOptions extends V2TextOptions {
    omitEmpty?: boolean;
    omitIfEmpty?: boolean;
    fallback?: string;
}
export interface V2SectionBlockOptions extends V2FieldsOptions {
    separator?: boolean | "small" | "large";
}
export interface V2QuoteOptions {
    ignoreEmpty?: boolean;
    maxLength?: number;
    fallback?: string;
}
export interface V2SmartTextOptions {
    overflow?: "file" | "clip" | "split";
    maxLength?: number;
    limit?: number;
    filename?: string;
    fileDescription?: string;
    spoiler?: boolean;
    preview?: boolean;
    previewLimit?: number;
    overflowNotice?: string;
    codeBlock?: string;
    chunkSize?: number;
    fallbackToFile?: boolean;
    ignoreEmpty?: boolean;
}
export interface V2ButtonObjectOptions {
    label?: string;
    customId?: string;
    id?: string;
    style?: ButtonStyleResolvable;
    url?: string;
    emoji?: EmojiInput;
    disabled?: boolean;
    skuId?: string;
}
export type V2ButtonTuple = [
    label: string,
    customId?: string | null,
    style?: ButtonStyleResolvable,
    url?: string,
    extra?: Partial<V2ButtonObjectOptions>
];
export type V2ButtonInput = ButtonBuilder | V2ButtonObjectOptions | V2ButtonTuple;
export interface V2SectionOptions extends V2TextOptions {
    thumbnail?: string | ThumbnailBuilder | {
        url?: string | null;
        description?: string;
        spoiler?: boolean;
        size?: ThumbnailSizeInput;
    } | null;
    thumbnailDescription?: string;
    thumbnailSpoiler?: boolean;
    thumbnailSize?: ThumbnailSizeInput;
    button?: ButtonBuilder | V2ButtonObjectOptions;
    overflow?: V2OverflowMenuBuilder | V2OverflowMenuOptions | ((menu: OverflowMenuProxy) => unknown) | {
        toJSON(): any;
    };
    overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions;
    overflowPlaceholder?: string;
    placeholder?: string;
    fallbackToText?: boolean;
}
export interface V2OverflowSectionOptions extends V2TextOptions {
    id?: number;
    customId?: string;
    disabled?: boolean;
    placeholder?: string;
    overflowPlaceholder?: string;
    overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions;
}
export interface V2OverflowRowOptions {
    placeholder?: string;
    overflowPlaceholder?: string;
    overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions;
}
export type V2RowElementInput = V2ButtonInput | V2OverflowMenuBuilder | {
    type: "overflow" | 25;
    overflow?: V2OverflowMenuBuilder | V2OverflowMenuOptions | ((menu: OverflowMenuProxy) => unknown);
    placeholder?: string;
    overflowPlaceholder?: string;
    overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions;
    groups?: V2OverflowMenuOptions["groups"];
    items?: V2OverflowMenuOptions["items"];
} | {
    toJSON(): any;
};
export interface V2GalleryItemObject {
    url: string;
    description?: string;
    spoiler?: boolean;
}
export type V2GalleryEntry = string | MediaGalleryItemBuilder | V2GalleryItemObject | null | undefined | false;
export type V2GalleryInput = MediaGalleryBuilder | V2GalleryEntry | V2GalleryEntry[];
export interface V2GalleryOptions {
    description?: string;
    spoiler?: boolean;
    ignoreEmpty?: boolean;
    ignoreInvalid?: boolean;
    autoSplit?: boolean;
}
export interface V2AttachmentOptions {
    name?: string;
    description?: string;
}
export interface V2FileOptions extends V2AttachmentOptions {
    spoiler?: boolean;
    attachment?: Buffer | Uint8Array | string | AttachmentBuilder;
}
export interface V2FileInput {
    source: Buffer | Uint8Array | string | AttachmentBuilder;
    name?: string;
    description?: string;
    spoiler?: boolean;
}
export interface V2StringSelectOption {
    label: string;
    value?: string;
    description?: string;
    emoji?: EmojiInput;
    default?: boolean;
}
export type V2SelectOptionTuple = [
    label: string,
    value?: string,
    description?: string,
    emoji?: EmojiInput,
    isDefault?: boolean
];
export interface V2SelectMenuConfig {
    type?: "string" | "user" | "role" | "channel" | "mentionable";
    customId?: string;
    id?: string;
    placeholder?: string;
    minValues?: number;
    maxValues?: number;
    disabled?: boolean;
    options?: Array<V2StringSelectOption | V2SelectOptionTuple | StringSelectMenuOptionBuilder>;
    channelTypes?: ChannelType[];
    defaultValues?: Array<string | {
        id: string;
        type: number;
    }>;
    defaultUsers?: string[];
    defaultRoles?: string[];
    defaultChannels?: string[];
}
export interface V2PayloadOptions {
    ephemeral?: boolean;
    suppressNotifications?: boolean;
    flags?: number;
    safeMentions?: boolean;
    allowedMentions?: MessageMentionOptions;
    files?: BaseMessageOptions["files"];
    forceOverflowFallback?: boolean;
    forceNativeOverflow?: boolean;
    validate?: boolean;
}
export interface V2BuildOptions {
    forceOverflowFallback?: boolean;
    forceNativeOverflow?: boolean;
    validate?: boolean;
}
export interface V2BuiltPayload {
    components: TopLevelV2Component[];
    flags: number;
    files?: Array<AttachmentBuilder | NonNullable<BaseMessageOptions["files"]>[number]>;
    allowedMentions?: MessageMentionOptions;
}
export type TopLevelV2Component = ContainerBuilder | SectionBuilder | TextDisplayBuilder | SeparatorBuilder | MediaGalleryBuilder | FileBuilder | ActionRowBuilder<any>;
