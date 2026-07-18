import React, { useMemo } from "react";
import { motion } from "motion/react";
import { Dog } from "../types";

interface DogCardProps {
  dog: Dog;
  onClick: () => void;
  showStatus?: boolean;
}

export const DogCard: React.FC<DogCardProps> = ({ dog, onClick, showStatus = false }) => {
  // Generate a reproducible slight random rotation between -2.5 and +2.5 degrees based on the dog id
  const rotation = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < dog.id.length; i++) {
      hash = dog.id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const degrees = (hash % 50) / 10 - 2.5; // -2.5 to +2.5
    return degrees;
  }, [dog.id]);

  return (
    <motion.div
      id={`dog-card-${dog.id}`}
      style={{ originX: 0.5, originY: 0 }}
      animate={{ rotate: rotation }}
      whileHover={{ rotate: 0, y: -4, scale: 1.02 }}
      whileTap={{ rotate: 0, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
      onClick={onClick}
      className="relative flex flex-col items-center bg-[#F5EFE1] p-4 pt-6 pb-5 rounded-[4px] shadow-[0_10px_25px_rgba(0,0,0,0.4)] cursor-pointer select-none text-[#20242B] border-t-2 border-[#d5cebf]/50 overflow-hidden"
    >
      {/* Grey clip graphic at the top edge overlapping by 5px */}
      <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-2.5 bg-[#A0A0A0] rounded-[2px] shadow-[0_2px_4px_rgba(0,0,0,0.2)] z-10" />

      {/* Hanging hole representation under the clip */}
      <div className="w-2.5 h-2.5 rounded-full bg-[#1B2A38] opacity-35 mb-4 shadow-inner" />

      {/* Square photo thumbnail */}
      <div className="relative w-full aspect-square bg-[#ddd] rounded-[2px] overflow-hidden shadow-inner flex items-center justify-center">
        {dog.photoUrl ? (
          <img
            src={dog.photoUrl}
            alt={dog.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#20242B]/40">
            <span className="font-serif text-3xl font-bold">
              {dog.name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {/* Name below heading in Fraunces serif */}
      <h3 className="mt-3.5 font-serif text-xl font-bold tracking-tight text-[#20242B] truncate w-full text-center">
        {dog.name}
      </h3>

      {/* Optional Status Label for Search results */}
      {showStatus && (
        <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#B8863C] bg-[#B8863C]/10 px-2 py-0.5 rounded-full border border-[#B8863C]/20">
          {dog.kennel}
        </span>
      )}
    </motion.div>
  );
};
