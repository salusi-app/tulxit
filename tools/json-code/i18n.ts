import type { Lang } from '@/lib/context';

export interface JsonCodeDict {
  langLabel: string;
  rootClass: string;
  rootClassAria: string;
  packageOrNamespace: (isCsharp: boolean) => string;
  exampleBtn: string;
  clearBtn: string;
  styleLabel: string;
  javaStyles: {
    lombok: string;
    record: string;
    plain: string;
  };
  innerStaticClass: string;
  javaOptional: string;
  pythonStyles: {
    dataclass: string;
    pydantic: string;
  };
  zodSchema: string;
  naming: string;
  namingOptions: {
    auto: string;
    camel: string;
    snake: string;
    keep: string;
  };
  intType: string;
  intOptions: {
    auto: string;
    int: string;
    long: string;
  };
  decimalType: string;
  decimalOptions: {
    double: string;
    bigdecimal: string;
  };
  detectDates: string;
  sampleJsonLabel: string;
  sampleJsonPlaceholder: string;
  outputLabel: string;
  copyAll: string;
  copied: string;
  copyClass: string;
  emptyOutput: string;
  footnote: string;
}

export const jsonCodeDict: Record<Lang, JsonCodeDict> = {
  id: {
    langLabel: 'Bahasa',
    rootClass: 'Kelas root',
    rootClassAria: 'Nama kelas root',
    packageOrNamespace: (isCsharp) => (isCsharp ? 'Namespace' : 'Package'),
    exampleBtn: 'Contoh',
    clearBtn: 'Bersihkan',
    styleLabel: 'Gaya',
    javaStyles: {
      lombok: 'Lombok (@Data)',
      record: 'record',
      plain: 'POJO + getter/setter',
    },
    innerStaticClass: 'Inner static',
    javaOptional: 'Optional<T>',
    pythonStyles: {
      dataclass: 'dataclass',
      pydantic: 'pydantic',
    },
    zodSchema: 'Skema Zod',
    naming: 'Penamaan',
    namingOptions: {
      auto: 'Otomatis per bahasa',
      camel: 'camelCase',
      snake: 'snake_case',
      keep: 'Sesuai JSON',
    },
    intType: 'Bilangan bulat',
    intOptions: {
      auto: 'int / long otomatis',
      int: 'int',
      long: 'long',
    },
    decimalType: 'Desimal',
    decimalOptions: {
      double: 'double',
      bigdecimal: 'BigDecimal / decimal',
    },
    detectDates: 'Deteksi tanggal',
    sampleJsonLabel: 'JSON contoh',
    sampleJsonPlaceholder: 'Tempel JSON (objek, atau array berisi objek)',
    outputLabel: 'Kode hasil',
    copyAll: 'Salin semua',
    copied: 'Disalin',
    copyClass: 'Salin kelas',
    emptyOutput: 'Hasil muncul di sini.',
    footnote: 'Array berisi banyak objek digabung: field yang tidak selalu ada ditandai opsional, nilai null ditandai nullable, dan bilangan bulat + desimal digabung jadi desimal. Array kosong tidak mengubah tipe. Output Java dan TypeScript/Zod diuji dengan javac dan tsc.',
  },
  en: {
    langLabel: 'Language',
    rootClass: 'Root class',
    rootClassAria: 'Root class name',
    packageOrNamespace: (isCsharp) => (isCsharp ? 'Namespace' : 'Package'),
    exampleBtn: 'Sample',
    clearBtn: 'Clear',
    styleLabel: 'Style',
    javaStyles: {
      lombok: 'Lombok (@Data)',
      record: 'record',
      plain: 'POJO + getters/setters',
    },
    innerStaticClass: 'Inner static',
    javaOptional: 'Optional<T>',
    pythonStyles: {
      dataclass: 'dataclass',
      pydantic: 'pydantic',
    },
    zodSchema: 'Zod schema',
    naming: 'Naming convention',
    namingOptions: {
      auto: 'Auto by language',
      camel: 'camelCase',
      snake: 'snake_case',
      keep: 'Match JSON key',
    },
    intType: 'Integer type',
    intOptions: {
      auto: 'Auto int / long',
      int: 'int',
      long: 'long',
    },
    decimalType: 'Decimal type',
    decimalOptions: {
      double: 'double',
      bigdecimal: 'BigDecimal / decimal',
    },
    detectDates: 'Detect dates',
    sampleJsonLabel: 'Sample JSON',
    sampleJsonPlaceholder: 'Paste JSON (object, or array of objects)',
    outputLabel: 'Generated code',
    copyAll: 'Copy all',
    copied: 'Copied',
    copyClass: 'Copy class',
    emptyOutput: 'Generated code will appear here.',
    footnote: 'Object arrays are deeply unified: omitted fields become optional, null becomes nullable, and mixed int/float becomes decimal. Empty arrays preserve element type. Generated Java and TypeScript/Zod code is verified against javac and tsc.',
  },
};
