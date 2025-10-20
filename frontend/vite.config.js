import { webcrypto as _webcrypto } from "node:crypto";
if (!(globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function")) {
  // @ts-ignore
  globalThis.crypto = _webcrypto;
}
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()] })
