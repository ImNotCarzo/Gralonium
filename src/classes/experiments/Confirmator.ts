import { CollectedInteraction, InteractionCollector, Message, User } from "discord.js";
import type { ButtonStyleResolvable } from "../builders/ComponentsV2Builder.js";
import type { EmojiInput } from "../builders/components/helpers.js";
import { AsyncFunction } from "../Loader.js";
import { Gralonium } from "../Client.js";
import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "../builders/components/helpers.js";
import * as StyleMapper_js_1 from "../builders/components/StyleMapper.js";
export type ConfirmatorOptions = {
  author: User;
  filter?: ConfirmatorProcess;
  timeout?: number;
  continueId?: string;
  cancelId?: string;
  disableOnEnd?: boolean;
};
export type ConfirmatorProcess = AsyncFunction<CollectedInteraction, any>;
export type ConfirmatorButtonSchema = {
  label?: string;
  style?: ButtonStyleResolvable;
  emoji?: EmojiInput;
  customId?: string;
};
export type ConfirmatorButtonsOptions = {
  continue?: ConfirmatorButtonSchema;
  cancel?: ConfirmatorButtonSchema;
};
class Confirmator {
  _author;
  _continue: ConfirmatorProcess = async () => null as any;
  _cancel = async (interaction: any) => interaction.reply({ content: "Cancelled process.", flags: discord_js_1.MessageFlags.Ephemeral });
  _filter = async (interaction: any) =>
    interaction.reply({ content: "This interaction isn't for you!", flags: discord_js_1.MessageFlags.Ephemeral });
  filter: ConfirmatorProcess = async (interaction: any) => interaction.user.id !== this._author.id;
  _continueId = "continueButton";
  _cancelId = "cancelButton";
  _disableOnEnd = true;
  timeout: number;
  message?: Message;
  bot: Gralonium;

  constructor(bot: Gralonium, options: ConfirmatorOptions) {
    this._author = options.author;
    this.bot = bot;
    if (options.filter) this.filter = options.filter;
    if (options.continueId) this._continueId = options.continueId;
    if (options.cancelId) this._cancelId = options.cancelId;
    if (options.disableOnEnd !== undefined) this._disableOnEnd = Boolean(options.disableOnEnd);
    this.timeout = options.timeout ?? 60;
  }

  setContinueProcess(predicate: ConfirmatorProcess): this {
    this._continue = predicate;
    return this;
  }

  setCancelProcess(predicate: ConfirmatorProcess): this {
    this._cancel = predicate;
    return this;
  }

  setFilterErrorProcess(predicate: ConfirmatorProcess): this {
    this._filter = predicate;
    return this;
  }

  setFilterCheckProcess(predicate: ConfirmatorProcess): this {
    this.filter = predicate;
    return this;
  }

  setMessage(message: Message): this {
    this.message = message;
    return this;
  }

  static Buttons(options?: ConfirmatorButtonsOptions): import("discord.js").APIActionRowComponent< | import("discord.js").APIStringSelectComponent | import("discord.js").APIChannelSelectComponent | import("discord.js").APIMentionableSelectComponent | import("discord.js").APIUserSelectComponent | import("discord.js").APIRoleSelectComponent | import("discord.js").APIButtonComponent | import("discord.js").APITextInputComponent > {
    const continueStyle =
      options?.continue?.style !== undefined ? StyleMapper_js_1.mapButtonStyle(options.continue.style) : discord_js_1.ButtonStyle.Danger;
    const cancelStyle =
      options?.cancel?.style !== undefined ? StyleMapper_js_1.mapButtonStyle(options.cancel.style) : discord_js_1.ButtonStyle.Success;

    const continueButton = new discord_js_1.ButtonBuilder()
      .setLabel(options?.continue?.label || "Continue")
      .setStyle(continueStyle)
      .setCustomId(options?.continue?.customId || "continueButton");
    if (options?.continue?.emoji) {
      const parsed = helpers_js_1.parseEmoji(options.continue.emoji);
      if (parsed) continueButton.setEmoji(parsed);
    }

    const cancelButton = new discord_js_1.ButtonBuilder()
      .setLabel(options?.cancel?.label || "Cancel")
      .setStyle(cancelStyle)
      .setCustomId(options?.cancel?.customId || "cancelButton");
    if (options?.cancel?.emoji) {
      const parsed = helpers_js_1.parseEmoji(options.cancel.emoji);
      if (parsed) cancelButton.setEmoji(parsed);
    }

    return new discord_js_1.ActionRowBuilder().addComponents(continueButton, cancelButton).toJSON() as any;
  }

  async #disableMessageComponents() {
    if (!this._disableOnEnd) return;
    await helpers_js_1.disableMessageComponents(this.message);
  }

  start(): InteractionCollector<any> {
    if (!this.message) {
      throw new Error("Confirmator.start() requires a message via setMessage().");
    }

    const collector = this.message.createMessageComponentCollector({
      time: this.timeout * 1000,
      componentType: discord_js_1.ComponentType.Button,
    });

    collector.on("collect", async (interaction: any) => {
      if (interaction.customId !== this._continueId && interaction.customId !== this._cancelId) {
        return;
      }

      if (await this.filter(interaction)) {
        await this._filter(interaction);
        return;
      }

      if (interaction.customId === this._continueId) {
        await interaction.deferUpdate().catch(() => null);
        collector.stop("confirmed");
        await this._continue(interaction);
        return;
      }

      await interaction.deferUpdate().catch(() => null);
      collector.stop("cancelled");
      await this._cancel(interaction);
    });

    collector.on("end", async () => {
      await this.#disableMessageComponents();
    });

    return collector;
  }
}

export { Confirmator };
