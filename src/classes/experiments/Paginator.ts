import { ButtonStyle, CollectedInteraction, InteractionCollector, Message, User } from "discord.js";
import type { ButtonStyleResolvable } from "../builders/ComponentsV2Builder.js";
import type { EmojiInput } from "../builders/components/helpers.js";
import { AsyncFunction } from "../Loader.js";
import { Gralonium } from "../Client.js";
import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "../builders/components/helpers.js";
import * as StyleMapper_js_1 from "../builders/components/StyleMapper.js";
import * as ComponentsV2Builder_js_1 from "../builders/ComponentsV2Builder.js";
export type ButtonSchema = {
  style?: ButtonStyle | ButtonStyleResolvable;
  label?: string;
  emoji?: EmojiInput;
  customId?: string;
  disabled?: boolean;
};
export type PaginatorProcess = AsyncFunction<CollectedInteraction, any>;
export type PaginatorOptions<P = any> = {
  pages: P[];
  author: User;
  filter?: PaginatorProcess;
  timeout?: number;
  previousId?: string;
  nextId?: string;
  disableOnEnd?: boolean;
};
export type PaginatorButtonsOptions = {
  next?: ButtonSchema;
  previous?: ButtonSchema;
};
class Paginator<P = any> {
  pages: P[];
  filter: PaginatorProcess = async (interaction: any) => interaction.user.id !== this._author.id;
  bot: Gralonium;
  message?: Message;
  timeout: number;
  _author;
  _page = 0;
  _previousId = "previousButton";
  _nextId = "continueButton";
  _disableOnEnd = true;
  _filter = async (interaction: any) =>
    interaction.reply({ content: "This interaction isn't for you!", flags: discord_js_1.MessageFlags.Ephemeral });
  _update = async (content: any) => {
    const msg: any = this.message;
    if (ComponentsV2Builder_js_1.ComponentsV2Builder.isBuilder(content)) {
      return msg.edit(content.toPayload());
    }
    if (content && typeof content === "object" && (content.components || content.embeds || content.content !== undefined)) {
      return msg.edit(content);
    }
    return msg.edit({ content: content.toString() });
  };

  constructor(bot: Gralonium, options: PaginatorOptions<P>) {
    this.bot = bot;
    this.pages = options.pages;
    this._author = options.author;
    if (options.filter) this.filter = options.filter;
    if (options.previousId) this._previousId = options.previousId;
    if (options.nextId) this._nextId = options.nextId;
    if (options.disableOnEnd !== undefined) this._disableOnEnd = Boolean(options.disableOnEnd);
    this.timeout = options.timeout ?? 60;
  }

  get page(): P {
    return this.pages[this._page];
  }

  get pageNumber(): number {
    return this._page + 1;
  }

  get pagesFooter(): string {
    return `${this._page + 1}/${this.pages.length}`;
  }

  setUpdateProcess(predicate: AsyncFunction<P, any>): this {
    this._update = predicate;
    return this;
  }

  setFilterProcess(predicate: PaginatorProcess): this {
    this._filter = predicate;
    return this;
  }

  setFilterCheckProcess(predicate: PaginatorProcess): this {
    this.filter = predicate;
    return this;
  }

  setMessage(message: Message): this {
    this.message = message;
    return this;
  }

  static Buttons(options?: PaginatorButtonsOptions): import("discord.js").APIActionRowComponent< | import("discord.js").APIStringSelectComponent | import("discord.js").APIChannelSelectComponent | import("discord.js").APIMentionableSelectComponent | import("discord.js").APIUserSelectComponent | import("discord.js").APIRoleSelectComponent | import("discord.js").APIButtonComponent | import("discord.js").APITextInputComponent > {
    const nextStyle = options?.next?.style !== undefined ? StyleMapper_js_1.mapButtonStyle(options.next.style) : discord_js_1.ButtonStyle.Primary;
    const prevStyle =
      options?.previous?.style !== undefined ? StyleMapper_js_1.mapButtonStyle(options.previous.style) : discord_js_1.ButtonStyle.Primary;

    const nextButton = new discord_js_1.ButtonBuilder()
      .setCustomId(options?.next?.customId || "continueButton")
      .setStyle(nextStyle)
      .setLabel(options?.next?.label || "Next");
    if (options?.next?.emoji) {
      const parsed = helpers_js_1.parseEmoji(options.next.emoji);
      if (parsed) nextButton.setEmoji(parsed);
    }
    if (options?.next?.disabled !== undefined) {
      nextButton.setDisabled(Boolean(options.next.disabled));
    }

    const previousButton = new discord_js_1.ButtonBuilder()
      .setCustomId(options?.previous?.customId || "previousButton")
      .setStyle(prevStyle)
      .setLabel(options?.previous?.label || "Previous");
    if (options?.previous?.emoji) {
      const parsed = helpers_js_1.parseEmoji(options.previous.emoji);
      if (parsed) previousButton.setEmoji(parsed);
    }
    if (options?.previous?.disabled !== undefined) {
      previousButton.setDisabled(Boolean(options.previous.disabled));
    }

    return new discord_js_1.ActionRowBuilder().addComponents(previousButton, nextButton).toJSON() as any;
  }

  async #disableMessageComponents() {
    if (!this._disableOnEnd) return;
    await helpers_js_1.disableMessageComponents(this.message);
  }

  start(): InteractionCollector<any> {
    if (!this.message) {
      throw new Error("Paginator.start() requires a message via setMessage().");
    }
    if (!Array.isArray(this.pages) || this.pages.length === 0) {
      throw new Error("Paginator.start() requires at least one page.");
    }

    const collector = this.message.createMessageComponentCollector({
      time: this.timeout * 1000,
      componentType: discord_js_1.ComponentType.Button,
    });

    collector.on("collect", async (interaction: any) => {
      if (interaction.customId !== this._previousId && interaction.customId !== this._nextId) {
        return;
      }

      if (await this.filter(interaction)) {
        await this._filter(interaction);
        return;
      }

      if (interaction.customId === this._previousId) {
        await interaction.deferUpdate().catch(() => null);
        this._page = this._page <= 0 ? this.pages.length - 1 : this._page - 1;
        await this._update(this.pages[this._page]);
        return;
      }

      await interaction.deferUpdate().catch(() => null);
      this._page = this._page + 1 >= this.pages.length ? 0 : this._page + 1;
      await this._update(this.pages[this._page]);
    });

    collector.on("end", async () => {
      await this.#disableMessageComponents();
    });

    return collector;
  }
}

export { Paginator };
