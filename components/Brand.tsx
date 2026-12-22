import IntentLink from "./IntentLink";
import Image from "next/image";
import { assetPath } from "@/utils/assetPath";

/** Mountain emblem and wordmark, linking home. */
export default function Brand() {
  return (
    <IntentLink href="/" className="brand" aria-label="仙人指路">
      <Image
        src={assetPath("/brand/mountain.svg")}
        width={42}
        height={42}
        alt=""
        unoptimized
      />
      <span aria-hidden="true" />
    </IntentLink>
  );
}
