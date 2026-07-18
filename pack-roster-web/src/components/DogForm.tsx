import React, { useState, useEffect, useRef } from "react";
import { Trash2, Image as ImageIcon, Camera, Upload, AlertTriangle, X } from "lucide-react";
import { Dog, BUILDINGS, PRESET_DOG_PHOTOS, KennelStatus } from "../types";

interface DogFormProps {
  dog?: Dog | null; // Null means Add mode, object means Edit mode
  onSave: (data: { name: string; photoUrl: string; kennel: string }) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export const DogForm: React.FC<DogFormProps> = ({ dog, onSave, onCancel, onDelete }) => {
  const [name, setName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [kennel, setKennel] = useState<string>("Not currently boarding");
  const [isCompressing, setIsCompressing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [formError, setFormError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pre-fill fields if in edit mode
  useEffect(() => {
    if (dog) {
      setName(dog.name);
      setPhotoUrl(dog.photoUrl);
      setKennel(dog.kennel);
    } else {
      setName("");
      setPhotoUrl("");
      setKennel("Not currently boarding");
    }
    setShowDeleteConfirm(false);
    setFormError("");
  }, [dog]);

  // Handle local image file selection and compression
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    setFormError("");

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Create canvas to resize/compress image
        const canvas = document.createElement("canvas");
        const maxDimension = 300; // Resize to 300px max width/height for fast synced uploads
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress quality to 0.7 JPEG
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.7);
          setPhotoUrl(compressedDataUrl);
        }
        setIsCompressing(false);
      };
      img.onerror = () => {
        setFormError("Could not load selected image.");
        setIsCompressing(false);
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = () => {
      setFormError("Could not read selected file.");
      setIsCompressing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError("Please enter the dog's name.");
      return;
    }
    onSave({
      name: name.trim(),
      photoUrl: photoUrl || "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&q=80&w=200", // Default cute dog
      kennel
    });
  };

  return (
    <div id="dog-form-container" className="max-w-md mx-auto bg-[#1B2A38] p-6 rounded-xl border border-[#B8863C]/30 text-white shadow-2xl">
      <h2 className="font-serif text-2xl font-bold text-[#B8863C] mb-6 border-b border-[#B8863C]/20 pb-3">
        {dog ? `Edit Dog: ${dog.name}` : "+ Add New Dog"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* PHOTO PICKER */}
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-[#B8863C] mb-2 font-medium">
            Dog Photo (Required)
          </label>
          
          {/* Main Photo Display & Trigger Area */}
          <div className="flex flex-col items-center gap-4">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="relative w-44 h-44 rounded-lg bg-slate-800 border-2 border-dashed border-[#B8863C]/40 hover:border-[#B8863C] transition-all cursor-pointer flex flex-col items-center justify-center overflow-hidden group shadow-lg"
            >
              {photoUrl ? (
                <>
                  <img src={photoUrl} alt="Dog Preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-xs">
                    <Camera className="w-6 h-6 mb-1 text-[#B8863C]" />
                    <span>Change Photo</span>
                  </div>
                </>
              ) : (
                <div className="text-center p-4">
                  {isCompressing ? (
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-t-[#B8863C] border-slate-700 mx-auto" />
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2 group-hover:text-[#B8863C] transition-colors" />
                      <span className="text-xs text-slate-300 font-sans block mb-1">Upload Photo</span>
                      <span className="text-[10px] text-slate-500 font-sans block">Tap to select file</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Hidden Input File Picker */}
            <input 
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* QUICK PRESET SELECTOR (Adored by staff - makes adding fast & visual!) */}
            <div className="w-full">
              <span className="block text-[11px] font-sans text-center text-slate-400 mb-2">
                Or pick a standard boarding avatar:
              </span>
              <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-amber-600/50">
                {PRESET_DOG_PHOTOS.map((preset, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => {
                      setPhotoUrl(preset.url);
                      setFormError("");
                    }}
                    className={`flex-shrink-0 w-12 h-12 rounded-full overflow-hidden border-2 transition-all hover:scale-105 active:scale-95 ${
                      photoUrl === preset.url ? "border-[#B8863C] ring-2 ring-[#B8863C]/30" : "border-slate-600 opacity-70 hover:opacity-100"
                    }`}
                    title={preset.name}
                  >
                    <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* DOG NAME */}
        <div>
          <label htmlFor="dog-name-input" className="block font-mono text-xs uppercase tracking-wider text-[#B8863C] mb-2 font-medium">
            Dog Name *
          </label>
          <input
            id="dog-name-input"
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (formError) setFormError("");
            }}
            placeholder="e.g. Buster"
            className="w-full bg-slate-900 border border-slate-700 focus:border-[#B8863C] focus:ring-1 focus:ring-[#B8863C] outline-none rounded-lg px-4 py-2.5 font-sans transition-colors placeholder:text-slate-500"
          />
        </div>

        {/* KENNEL STATUS DROPDOWN */}
        <div>
          <label htmlFor="dog-kennel-select" className="block font-mono text-xs uppercase tracking-wider text-[#B8863C] mb-2 font-medium">
            Kennel Assignment
          </label>
          <select
            id="dog-kennel-select"
            value={kennel}
            onChange={(e) => setKennel(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 focus:border-[#B8863C] focus:ring-1 focus:ring-[#B8863C] outline-none rounded-lg px-4 py-2.5 font-sans text-white transition-colors"
          >
            <option value="Not currently boarding">Not currently boarding</option>
            {BUILDINGS.map((building) => (
              <option key={building} value={building}>
                {building}
              </option>
            ))}
          </select>
        </div>

        {formError && (
          <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-lg text-red-300 text-xs text-center font-sans">
            {formError}
          </div>
        )}

        {/* ACTIONS */}
        <div className="pt-2 space-y-3">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 border border-slate-700 hover:bg-slate-800 py-2.5 rounded-lg text-sm font-sans font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCompressing}
              className="flex-1 bg-[#B8863C] hover:bg-[#a37430] text-white py-2.5 rounded-lg text-sm font-sans font-medium transition-all hover:shadow-lg hover:shadow-[#B8863C]/20"
            >
              Save Changes
            </button>
          </div>

          {/* REMOVE LINK FOR EDIT MODE */}
          {dog && onDelete && !showDeleteConfirm && (
            <div className="text-center pt-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="text-[#B5533C] hover:text-red-400 font-sans text-xs underline transition-colors"
              >
                Remove this dog from the roster
              </button>
            </div>
          )}
        </div>
      </form>

      {/* INLINE CONFIRMATION PANEL (No system alert as requested) */}
      {showDeleteConfirm && dog && onDelete && (
        <div className="mt-6 p-4 bg-red-950/50 border-2 border-[#B5533C]/40 rounded-xl space-y-4 animate-fadeIn">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B5533C] shrink-0 mt-0.5" />
            <p className="text-xs text-red-200 font-sans leading-relaxed">
              Remove <strong className="font-serif text-[#B5533C]">{dog.name}</strong> from the roster? This can't be undone.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(false)}
              className="flex-1 bg-slate-800 hover:bg-slate-700 py-2 rounded-lg text-xs font-sans font-medium transition-colors border border-slate-700"
            >
              Keep {dog.name}
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="flex-1 bg-[#B5533C] hover:bg-red-700 text-white py-2 rounded-lg text-xs font-sans font-medium transition-colors hover:shadow-lg hover:shadow-red-900/30"
            >
              Yes, remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
