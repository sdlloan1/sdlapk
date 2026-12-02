const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from "react";

import { AVATARS } from "@/lib/avatars";
import { Image } from "@/components/ui/image";
import { Check, Loader2, Trash2, X } from "lucide-react";

export default function AvatarPicker({ user, onClose, onSaved }) {
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");

  const choose = async (avatar) => {
    setSaving(avatar.id);
    setError("");
    try {
      await db.entities.User.update(user.id, {
        avatar_id: avatar.id,
        profile_picture: avatar.url,
      });
      onSaved?.();
      onClose();
    } catch (e) {
      setError("Could not set this avatar. Please try again.");
    } finally {
      setSaving("");
    }
  };

  const remove = async () => {
    setSaving("remove");
    setError("");
    try {
      await db.entities.User.update(user.id, { avatar_id: "", profile_picture: "" });
      onSaved?.();
      onClose();
    } catch (e) {
      setError("Could not remove your picture. Please try again.");
    } finally {
      setSaving("");
    }
  };

  const groups = [
    { label: "Male", list: AVATARS.filter((a) => a.gender === "male") },
    { label: "Female", list: AVATARS.filter((a) => a.gender === "female") },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center px-4 pb-4 bg-black/30 backdrop-blur-sm">
      <div className="neu-card p-5 w-full max-w-md neu-pop max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-base font-bold sdl-gradient-text">Choose your avatar</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Pick a character to use as your profile picture.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full neu-inset-sm flex items-center justify-center text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {groups.map((g) => (
          <div key={g.label} className="mb-4">
            <p className="text-[10px] font-semibold text-slate-500 mb-2 ml-1">{g.label}</p>
            <div className="grid grid-cols-4 gap-2">
              {g.list.map((a) => {
                const selected = user.avatar_id === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => choose(a)}
                    disabled={!!saving}
                    className={`relative rounded-full p-1.5 transition-transform active:scale-95 disabled:opacity-60 ${selected ? "neu-inset" : "neu-card-sm"}`}
                  >
                    <Image src={a.url} alt={a.label} fittingType="fill" className="w-full aspect-square rounded-full overflow-hidden object-cover" />
                    {selected && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-sdl-green flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" />
                      </span>
                    )}
                    {saving === a.id && (
                      <span className="absolute inset-0 rounded-full bg-white/60 flex items-center justify-center">
                        <Loader2 className="w-4 h-4 animate-spin text-sdl-orange" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {error && <p className="text-[11px] text-sdl-red text-center mb-2">{error}</p>}

        {(user.avatar_id || user.profile_picture) && (
          <button
            onClick={remove}
            disabled={!!saving}
            className="neu-btn w-full h-11 rounded-xl text-sdl-red text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {saving === "remove" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Remove profile picture
          </button>
        )}
      </div>
    </div>
  );
}