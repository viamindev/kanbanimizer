import type { Section } from "@/db/schema/sections";
import type { Board } from "@/db/schema/boards";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
      };

      membership?: {
        role: "owner" | "member" | "viewer";
        projectId: string;
      };

      section?: Section;
      board?: Board;
    }
  }
}

// oxlint-disable-next-line unicorn/require-module-specifiers
export { };
