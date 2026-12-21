import fs from "node:fs";
import path from "node:path";

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) {
      walk(file);
      continue;
    }
    if (!file.endsWith(".ts")) continue;
    let source = fs.readFileSync(file, "utf8");
    if (!source.includes("revalidateTag(CMS_TAG)")) continue;
    source = source.replace(/import \{ revalidateTag \} from "next\/cache";\r?\n/, "");
    source = source.replace(
      'import { CMS_TAG } from "@/lib/cms/content";',
      'import { revalidateCms } from "@/lib/cms/content";',
    );
    source = source.replaceAll("revalidateTag(CMS_TAG)", "revalidateCms()");
    fs.writeFileSync(file, source);
    console.log("updated", file);
  }
}

walk("app/api/admin");
