import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// ESLint flat config (Next.js 16 menghapus `next lint`; jalankan `npm run lint`).
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Proyek belum memakai tipe Supabase hasil generate, jadi sebagian data bertipe longgar.
      "@typescript-eslint/no-explicit-any": "off",
      // Avatar berasal dari URL bebas (Supabase Storage / ui-avatars), <img> kecil sudah memadai.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);

export default eslintConfig;
