import type {
  ParsedSocialTarget,
  SocialPlatform,
  SocialPost,
} from "../../../shared/types.ts"
import { extractMetaPost } from "./meta.ts"
import { extractXPost } from "./x.ts"

const EXTRACTORS: Record<
  SocialPlatform,
  (target: ParsedSocialTarget) => Promise<SocialPost>
> = {
  x: (target) => extractXPost(target.id),
  instagram: extractMetaPost,
  threads: extractMetaPost,
}

export function extractByTarget(
  target: ParsedSocialTarget
): Promise<SocialPost> {
  return EXTRACTORS[target.platform](target)
}
