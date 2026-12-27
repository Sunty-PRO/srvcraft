export type LocalizedText = {
  en: string;
  ru: string;
};

export type ConfigFieldType = 'boolean' | 'number' | 'string' | 'select';

export type ConfigValue = boolean | number | string;

export type ConfigFormat = 'properties' | 'ini' | 'palworld-ini' | 'rust-cfg';

export interface ConfigFieldOption {
  value: string;
  label: LocalizedText;
}

export interface ConfigField {
  key: string;
  type: ConfigFieldType;
  default: ConfigValue;
  category: string;
  label: LocalizedText;
  description: LocalizedText;
  /** Emit the value verbatim in INI output instead of wrapping it in quotes. */
  raw?: boolean;
  min?: number;
  max?: number;
  options?: ConfigFieldOption[];
}

export interface ConfigCategory {
  id: string;
  label: LocalizedText;
}

export interface ConfigSchema {
  id: string;
  filename: string;
  format: ConfigFormat;
  headerComment?: string;
  categories: ConfigCategory[];
  fields: ConfigField[];
}
