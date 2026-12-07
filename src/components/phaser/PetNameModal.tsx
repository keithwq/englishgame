"use client";

import { useState } from "react";
import { petSpeciesDef } from "@/game/content/cosmetics";
import { withBasePath } from "@/lib/basePath";
import {
  ENGLISH_PET_NAME_ERROR,
  PET_ENGLISH_NAME_PRESETS,
  defaultEnglishPetName,
  isValidEnglishPetName,
  normalizeEnglishPetName,
} from "@/lib/petName";
import { playSfx } from "@/lib/sfx";
import SafeArtImage from "@/components/game/SafeArtImage";

function PetNameModalCard({
  initialName,
  species,
  required,
  onSaved,
  onClose,
}: {
  initialName: string;
  species: string;
  required: boolean;
  onSaved: (nextName: string) => void;
  onClose?: () => void;
}) {
  const def = petSpeciesDef(species);
  const [nameInput, setNameInput] = useState(() =>
    isValidEnglishPetName(initialName)
      ? normalizeEnglishPetName(initialName)
      : defaultEnglishPetName(species),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit() {
    if (saving) return;
    if (!isValidEnglishPetName(nameInput)) {
      setError(ENGLISH_PET_NAME_ERROR);
      return;
    }
    const normalized = normalizeEnglishPetName(nameInput);
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/pet/rename", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ petName: normalized }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; data?: { petName?: string }; error?: string }
        | null;
      if (!res.ok || !json?.ok) {
        setError(json?.error || "保存失败，请再试一次");
        setSaving(false);
        return;
      }
      playSfx("victory");
      setSaving(false);
      onSaved(json.data?.petName || normalized);
    } catch {
      setError("网络有点慢，再点一次试试");
      setSaving(false);
    }
  }

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!required && onClose) onClose();
      }}
    >
      <div
        className="kid-card animate-pop relative w-full max-w-sm rounded-[28px] p-5 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {!required && onClose && (
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 grid h-8 w-8 place-items-center rounded-full bg-[#EFE4D2] text-sm font-black text-[#7A685E] hover:bg-[#E5D5BC]"
          >
            ✕
          </button>
        )}

        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-[#F0DFC4] bg-[#FFF2D6]">
          {def.artImage ? (
            <SafeArtImage
              src={withBasePath(def.artImage)}
              alt={def.name}
              className="h-12 w-12 object-contain"
              fallbackEmoji={def.emoji}
              fallbackClassName="grid h-12 w-12 place-items-center text-4xl leading-none"
            />
          ) : (
            <span className="text-4xl leading-none">{def.emoji}</span>
          )}
        </div>

        <h2 className="font-game-display mt-3 text-xl font-black text-[#2C221E]">
          给你的语灵起个英文名
        </h2>
        <p className="mt-1 text-sm font-bold text-[#7A685E]">
          它会出现在每一句英文故事里哦
        </p>

        <input
          type="text"
          autoFocus
          maxLength={16}
          value={nameInput}
          onChange={(e) => {
            setError("");
            setNameInput(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleSubmit();
            }
          }}
          placeholder={defaultEnglishPetName(species)}
          className="mt-3.5 w-full rounded-2xl border-2 border-[#E2D2B8] bg-white px-4 py-2.5 text-center text-lg font-extrabold tracking-wide text-[#2C221E] outline-none focus:border-[#F3B352] focus:ring-2 focus:ring-[#FFE1A8]"
        />

        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {PET_ENGLISH_NAME_PRESETS.map((preset) => {
            const selected = normalizeEnglishPetName(nameInput) === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  playSfx("pop");
                  setError("");
                  setNameInput(preset);
                }}
                className={`rounded-xl px-3 py-1 text-xs font-extrabold transition active:scale-95 ${
                  selected
                    ? "bg-[#FFB84D] text-white shadow-xs"
                    : "bg-[#F3E9D8] text-[#5B493F] hover:bg-[#EADBC3]"
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>

        {error && (
          <p className="mt-2.5 text-xs font-extrabold text-[#C94435]">{error}</p>
        )}

        <div className="mt-4 space-y-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSubmit()}
            className="kid-btn-primary w-full py-3 text-base font-black disabled:opacity-55"
          >
            {saving ? "保存中…" : "就叫这个名字"}
          </button>

          {!required && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-1.5 text-xs font-bold text-[#8B766A] hover:text-[#2C221E]"
            >
              先不改了
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PetNameModal({
  open,
  initialName,
  species,
  required = false,
  onSaved,
  onClose,
}: {
  open: boolean;
  initialName: string;
  species: string;
  required?: boolean;
  onSaved: (nextName: string) => void;
  onClose?: () => void;
}) {
  if (!open) return null;
  return (
    <PetNameModalCard
      key={`${species}:${initialName}`}
      initialName={initialName}
      species={species}
      required={required}
      onSaved={onSaved}
      onClose={onClose}
    />
  );
}
