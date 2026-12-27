import type { ChannelType, ModalBuilder, ModalSubmitInteraction } from "discord.js";
import type { AccentColorInput, EmojiInput } from "./components/helpers.js";
export interface V2ModalLabelBase {
    id?: number;
    label: string;
    description?: string;
    customId?: string;
    custom_id?: string;
}
export interface V2ModalTextInputOptions extends V2ModalLabelBase {
    style?: "short" | "paragraph" | 1 | 2;
    placeholder?: string;
    value?: string;
    minLength?: number;
    min_length?: number;
    maxLength?: number;
    max_length?: number;
    required?: boolean;
}
export interface V2ModalChoiceOption {
    label: string;
    value?: string;
    description?: string;
    default?: boolean;
    emoji?: EmojiInput;
}
export interface V2ModalStringSelectOptions extends V2ModalLabelBase {
    options: V2ModalChoiceOption[];
    placeholder?: string;
    minValues?: number;
    min_values?: number;
    maxValues?: number;
    max_values?: number;
    required?: boolean;
}
export interface V2ModalEntitySelectOptions extends V2ModalLabelBase {
    placeholder?: string;
    defaultValues?: Array<string | {
        id: string;
        type: "user" | "role" | "channel";
    }>;
    default_values?: Array<{
        id: string;
        type: "user" | "role" | "channel";
    }>;
    defaultUsers?: string[];
    defaultRoles?: string[];
    defaultChannels?: string[];
    channelTypes?: ChannelType[];
    channel_types?: ChannelType[];
    minValues?: number;
    min_values?: number;
    maxValues?: number;
    max_values?: number;
    required?: boolean;
}
export interface V2ModalAnySelectOptions extends V2ModalEntitySelectOptions {
    type?: "string" | "user" | "role" | "mentionable" | "channel";
    options?: V2ModalChoiceOption[];
}
export interface V2ModalFileUploadOptions extends V2ModalLabelBase {
    minValues?: number;
    min_values?: number;
    maxValues?: number;
    max_values?: number;
    fileTypes?: string[];
    file_types?: string[];
    required?: boolean;
}
export interface V2ModalRadioGroupOptions extends V2ModalLabelBase {
    options: Omit<V2ModalChoiceOption, "emoji">[];
    required?: boolean;
}
export interface V2ModalCheckboxGroupOptions extends V2ModalLabelBase {
    options: Omit<V2ModalChoiceOption, "emoji">[];
    minValues?: number;
    min_values?: number;
    maxValues?: number;
    max_values?: number;
    required?: boolean;
}
export interface V2ModalCheckboxOptions extends V2ModalLabelBase {
    default?: boolean;
}
export interface V2ModalColorPickerOptions extends V2ModalLabelBase {
    required?: boolean;
    defaultColor?: AccentColorInput;
    default?: AccentColorInput;
}
export interface V2ModalOptions {
    customId?: string;
    custom_id?: string;
    id?: string;
    title?: string;
}
/**
 * Fluent builder for modern Discord Modals using Label (18) and all official modal components:
 * TextDisplay (10), TextInput (4), String/User/Role/Mentionable/Channel Select (3,5,6,7,8),
 * FileUpload (19), RadioGroup (21), CheckboxGroup (22), Checkbox (23), and ColorPicker (28).
 */
declare class V2ModalBuilder {
    #private;
    customId: string;
    title: string;
    components: Record<string, any>[];
    constructor(options?: V2ModalOptions);
    setCustomId(customId: string): this;
    setTitle(title: string): this;
    addTextDisplay(content: string | Array<string | false | null | undefined>, options?: {
        id?: number;
        ignoreEmpty?: boolean;
    }): this;
    addTextInput(config?: V2ModalTextInputOptions): this;
    addStringSelect(config?: V2ModalStringSelectOptions): this;
    addUserSelect(config?: V2ModalEntitySelectOptions): this;
    addRoleSelect(config?: V2ModalEntitySelectOptions): this;
    addMentionableSelect(config?: V2ModalEntitySelectOptions): this;
    addChannelSelect(config?: V2ModalEntitySelectOptions): this;
    addSelect(config?: V2ModalAnySelectOptions): this;
    addFileUpload(config?: V2ModalFileUploadOptions): this;
    addRadioGroup(config?: V2ModalRadioGroupOptions): this;
    addCheckboxGroup(config?: V2ModalCheckboxGroupOptions): this;
    addCheckbox(config?: V2ModalCheckboxOptions): this;
    addColorPicker(config?: V2ModalColorPickerOptions): this;
    toJSON(): {
        custom_id: string;
        title: string;
        components: Record<string, any>[];
    };
    build(): ModalBuilder | V2ModalBuilder;
    /**
     * Extracts a flat `customId -> value` record from a Discord ModalSubmitInteraction
     * across all modern modal component types (TextInput, Selects, FileUpload, RadioGroup,
     * CheckboxGroup, Checkbox, and ColorPicker).
     */
    static extractFields(interaction: ModalSubmitInteraction | Record<string, any>): Record<string, any>;
}
export { V2ModalBuilder };
