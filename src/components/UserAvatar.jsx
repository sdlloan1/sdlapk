import React from "react";
import { Image } from "@/components/ui/image";
import { avatarUrl } from "@/lib/avatars";

// One place that decides how a user's picture looks: chosen avatar first,
// then any saved profile picture, then their initial.
export default function UserAvatar({ user, className = "w-10 h-10", textClassName = "text-sm" }) {
  const src = avatarUrl(user?.avatar_id) || user?.profile_picture || "";
  const name = user?.display_name || user?.full_name || user?.name || "";
  if (src) {
    return (
      <Image
        src={src}
        alt={name || "profile"}
        fittingType="fill"
        className={`${className} rounded-full overflow-hidden object-cover shrink-0`}
      />
    );
  }
  return (
    <div className={`${className} rounded-full sdl-gradient flex items-center justify-center text-white font-bold ${textClassName} shrink-0`}>
      {(name || user?.email || "?")[0]?.toUpperCase()}
    </div>
  );
}