import type { BaseInteraction, Client, Message, TextBasedChannel } from "discord.js";
import type { ComponentsV2Builder, V2BuiltPayload, V2PayloadOptions } from "../builders/ComponentsV2Builder.js";
import type { Context, ContextSendOptions } from "../Context.js";

export declare const OVERFLOW_SOURCE_SYMBOL: unique symbol;

export interface V2AdaptiveStatus {
  overflowAvailable: boolean;
  disabledUntil: number;
  ttlMs: number;
  forceMode: "native" | "fallback" | null;
  fallbackCount: number;
}

export interface V2AdaptiveConfigureOptions {
  ttlMs?: number;
  forceMode?: "native" | "fallback" | null;
}

export declare function unwrapOverflowFallbackInteraction<T = BaseInteraction>(interaction: T): T;

export declare function ensureOverflowInteractionBridge(client: Client | Record<string, any>): boolean;

export declare class OverflowMenuInteraction {
  client: Client | any;
  id: string;
  applicationId: string | null;
  type: number;
  token: string | null;
  version: number;
  componentType: number;
  customId: string;
  values: string[];
  channelId: string | null;
  guildId: string | null;
  guild: any;
  channel: any;
  user: any;
  member: any;
  message: any;
  locale: string | null;
  guildLocale: string | null;
  deferred: boolean;
  replied: boolean;
  ephemeral: boolean | null;
  rawData: Record<string, any>;

  constructor(client: Client | any, rawPacketData: Record<string, any>);
  isOverflowMenu(): boolean;
  isMenuActionItem(): boolean;
  isMessageComponent(): boolean;
  isChatInputCommand(): boolean;
  isAutocomplete(): boolean;
  isButton(): boolean;
  isModalSubmit(): boolean;
  isMessageContextMenuCommand(): boolean;
  isUserContextMenuCommand(): boolean;
  isChannelSelectMenu(): boolean;
  isMentionableSelectMenu(): boolean;
  isRoleSelectMenu(): boolean;
  isStringSelectMenu(): boolean;
  isUserSelectMenu(): boolean;
  reply(payload: string | Record<string, any>): Promise<any>;
  deferReply(options?: { flags?: number }): Promise<any>;
  deferUpdate(): Promise<any>;
  update(payload: string | Record<string, any>): Promise<any>;
  editReply(payload: string | Record<string, any>): Promise<any>;
  followUp(payload: string | Record<string, any>): Promise<any>;
}

export declare class V2Adaptive {
  static configure(options?: V2AdaptiveConfigureOptions): V2AdaptiveStatus;
  static isOverflowAvailable(now?: number): boolean;
  static markOverflowUnavailable(customTtlMs?: number, now?: number): V2AdaptiveStatus;
  static markOverflowAvailable(): V2AdaptiveStatus;
  static reset(): void;
  static getStatus(now?: number): V2AdaptiveStatus;
  static isOverflowRejectionError(error: unknown): boolean;
  static extractOverflowSource(payloadOrBuilder: unknown): {
    builder: ComponentsV2Builder;
    options?: V2PayloadOptions;
    usedNativeOverflow: boolean;
    canFallback: boolean;
  } | null;
  static attachOverflowSource<T extends Record<string, any>>(
    payload: T,
    sourceMeta: {
      builder: ComponentsV2Builder;
      options?: V2PayloadOptions;
      usedNativeOverflow: boolean;
      canFallback: boolean;
    }
  ): T;
  static executeWithFallback<T = any>(
    payloadOrBuilder: ComponentsV2Builder | V2BuiltPayload | Record<string, any>,
    executorFn: (payload: V2BuiltPayload | Record<string, any>) => Promise<T>,
    payloadOptions?: V2PayloadOptions
  ): Promise<T>;
  static send<T = Message<boolean> | any>(
    target: Context | TextBasedChannel | BaseInteraction | ((payload: V2BuiltPayload | Record<string, any>) => Promise<T>),
    builderOrPayload: ComponentsV2Builder | V2BuiltPayload | Record<string, any>,
    options?: V2PayloadOptions & ContextSendOptions & { followUp?: boolean }
  ): Promise<T>;
}
