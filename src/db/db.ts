import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

let instance: NeonHttpDatabase | undefined;

export function getDb(): NeonHttpDatabase {
  if (!instance) {
    const url = process.env.POSTGRES_URL;
    if (!url) {
      throw new Error("POSTGRES_URL is not set");
    }
    instance = drizzle(neon(url));
  }
  return instance;
}
