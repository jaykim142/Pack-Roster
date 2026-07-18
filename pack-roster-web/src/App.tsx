import { useState, useEffect, useMemo } from "react";
import { Plus, Search, HelpCircle, ClipboardList, ShieldAlert, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Dog, BUILDINGS } from "./types";
import { DogCard } from "./components/DogCard";
import { DogForm } from "./components/DogForm";
import { FirebaseStatusBanner } from "./components/FirebaseStatusBanner";
import { subscribeToDogs, saveDog, deleteDogById } from "./lib/firebase";

export default function App() {
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFormDog, setActiveFormDog] = useState<Dog | null | "new">(null); // "new" means adding, Dog means editing, null means closed
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Subscribe to live Firestore sync (with fallback to local storage)
  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = subscribeToDogs(
      (updatedDogs) => {
        setDogs(updatedDogs);
        setIsLoading(false);
      },
      (error) => {
        console.error("Subscription failed:", error);
        setIsLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Helper to trigger toast notifications
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Header Counts
  const assignedCount = useMemo(() => {
    return dogs.filter((d) => d.kennel !== "Not currently boarding").length;
  }, [dogs]);

  const totalCount = dogs.length;

  // Filtered Dogs based on Search
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return dogs.filter((d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
    );
  }, [dogs, searchQuery]);

  // Handle Save
  const handleSaveDog = async (formData: { name: string; photoUrl: string; kennel: string }) => {
    try {
      const dogToSave = {
        name: formData.name,
        photoUrl: formData.photoUrl,
        kennel: formData.kennel,
        id: activeFormDog && activeFormDog !== "new" ? activeFormDog.id : undefined,
      };

      await saveDog(dogToSave);
      triggerToast(
        activeFormDog === "new"
          ? `Added ${formData.name} to the roster!`
          : `Updated ${formData.name}'s details!`
      );
      setActiveFormDog(null);
    } catch (err) {
      console.error("Error saving dog:", err);
      triggerToast("Failed to save dog. Please try again.");
    }
  };

  // Handle Delete
  const handleDeleteDog = async () => {
    if (activeFormDog && activeFormDog !== "new") {
      try {
        const name = activeFormDog.name;
        await deleteDogById(activeFormDog.id);
        triggerToast(`Removed ${name} from the roster.`);
        setActiveFormDog(null);
      } catch (err) {
        console.error("Error deleting dog:", err);
        triggerToast("Failed to remove dog.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#1B2A38] text-white flex flex-col font-sans selection:bg-[#B8863C]/30 selection:text-[#F5EFE1]">
      {/* Firebase Status Banner and configuration helper */}
      <FirebaseStatusBanner />

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-6 lg:p-8 flex flex-col gap-6">
        
        {/* HEADER SECTION */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(184,134,60,0.3)] pb-5 pt-2">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#B8863C] tracking-tight">
              Pack Roster
            </h1>
            <p className="font-mono text-[10px] text-slate-400 mt-1 uppercase tracking-widest flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5 text-[#B8863C]" />
              Staff Dashboard
            </p>
          </div>

          {/* Counts Widget matching the design specification exactly */}
          <div className="font-mono text-sm tracking-wider text-white/70">
            CURRENTLY BOARDING: <span className="text-[#B8863C] font-bold">{assignedCount}</span> / <span className="text-white font-bold">{totalCount}</span> TOTAL
          </div>
        </header>

        {/* CONTROLS (SEARCH & ADD BUTTON) */}
        <section className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8863C]/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name..."
              className="w-full bg-white/5 border border-[rgba(184,134,60,0.4)] rounded-lg pl-11 pr-16 py-3 text-sm font-sans text-white placeholder:text-slate-400 outline-none focus:border-[#B8863C] focus:ring-1 focus:ring-[#B8863C] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 hover:text-white px-2 py-0.5 bg-white/5 border border-slate-700 rounded font-mono transition-colors"
              >
                CLEAR
              </button>
            )}
          </div>

          <button
            onClick={() => setActiveFormDog("new")}
            className="bg-[#B8863C] hover:bg-[#a37430] text-[#1B2A38] flex items-center gap-2 px-6 py-3 rounded-lg text-xs font-mono uppercase tracking-wider font-bold transition-all hover:shadow-lg hover:shadow-[#B8863C]/20 select-none shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Dog</span>
          </button>
        </section>

        {/* LOADING INDICATOR */}
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-t-[#B8863C] border-slate-700 mb-4" />
            <span className="font-mono text-xs uppercase tracking-widest text-slate-400">
              Loading Pack...
            </span>
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-8">
            
            {/* NO DOGS AT ALL */}
            {totalCount === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-900/30 border border-slate-800 p-12 rounded-2xl text-center max-w-md mx-auto my-8 flex flex-col items-center gap-4"
              >
                <div className="w-16 h-16 rounded-full bg-slate-800/80 flex items-center justify-center border border-[#B8863C]/20">
                  <ClipboardList className="w-8 h-8 text-[#B8863C]" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#B8863C]">
                  Roster is Empty
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed font-sans">
                  No dogs currently registered in the system. Tap the button below to add your first dog profile and check them into a building!
                </p>
                <button
                  onClick={() => setActiveFormDog("new")}
                  className="bg-[#B8863C]/15 hover:bg-[#B8863C]/30 text-[#B8863C] border border-[#B8863C]/30 hover:border-[#B8863C] px-5 py-2.5 rounded-xl text-xs font-sans font-semibold transition-all"
                >
                  Create First Dog Profile
                </button>
              </motion.div>
            )}

            {/* DEFAULT VIEW (Search empty) */}
            {totalCount > 0 && !searchQuery.trim() && (
              <div className="space-y-8">
                {/* Intro status for unassigned dogs */}
                {dogs.filter(d => d.kennel === "Not currently boarding").length > 0 && (
                  <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl flex items-center justify-between text-xs text-slate-400">
                    <span>
                      💡 {dogs.filter(d => d.kennel === "Not currently boarding").length} dogs are not currently checked into any building.
                    </span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-[#B8863C] font-mono uppercase">
                      Type name above to look them up
                    </span>
                  </div>
                )}

                {/* Grouped sections in exact requested order */}
                {BUILDINGS.map((buildingName) => {
                  const dogsInBuilding = dogs.filter(
                    (d) => d.kennel === buildingName
                  );

                  // Sections with zero dogs are hidden entirely
                  if (dogsInBuilding.length === 0) return null;

                  return (
                    <section
                      key={buildingName}
                      className="space-y-5 animate-fadeIn"
                    >
                      {/* Section header styled with right-extending line divider */}
                      <div className="flex items-center gap-3 w-full font-mono text-xs uppercase tracking-[2px] text-[#B8863C] mb-5">
                        <span className="shrink-0 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B8863C]" />
                          {buildingName} &bull; {dogsInBuilding.length} {dogsInBuilding.length === 1 ? "Dog" : "Dogs"}
                        </span>
                        <div className="flex-1 h-px bg-[rgba(184,134,60,0.2)]" />
                      </div>

                      {/* Responsive tag grid: exactly 3 columns on mobile as requested, scaling beautifully */}
                      <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
                        {dogsInBuilding.map((dog) => (
                          <DogCard
                            key={dog.id}
                            dog={dog}
                            onClick={() => setActiveFormDog(dog)}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })}

                {/* If there are dogs but none of them are checked in */}
                {assignedCount === 0 && (
                  <div className="text-center py-12 bg-slate-900/25 border border-dashed border-slate-800 rounded-2xl">
                    <p className="text-slate-400 text-sm font-sans">
                      All dogs are currently checked out.
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 font-sans">
                      Use the search bar above to look up dogs from the pack directory to assign them to a kennel building.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* SEARCH VIEW (Search query entered) */}
            {searchQuery.trim() && (
              <div className="space-y-5">
                <div className="flex items-center gap-3 w-full font-mono text-xs uppercase tracking-[2px] text-slate-400 mb-5">
                  <span className="shrink-0 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    Search Results for "{searchQuery}" &bull; {searchResults.length} {searchResults.length === 1 ? "Match" : "Matches"}
                  </span>
                  <div className="flex-1 h-px bg-slate-700/50" />
                </div>

                {searchResults.length === 0 ? (
                  <div className="text-center py-16 bg-slate-900/30 border border-slate-800 rounded-2xl max-w-sm mx-auto">
                    <ShieldAlert className="w-8 h-8 text-[#B5533C] mx-auto mb-3" />
                    <p className="text-slate-300 text-sm font-semibold font-serif">
                      No matching dogs found
                    </p>
                    <p className="text-slate-500 text-xs mt-1 font-sans px-4">
                      We couldn't find any dogs with the name "{searchQuery}". Double-check the spelling or click Add Dog to register them.
                    </p>
                  </div>
                ) : (
                  // Search view: Show every dog whose name matches, from entire directory regardless of status as a single grid with small status labels.
                  <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
                    {searchResults.map((dog) => (
                      <DogCard
                        key={dog.id}
                        dog={dog}
                        showStatus={true}
                        onClick={() => setActiveFormDog(dog)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ADD/EDIT MODAL OVERLAY */}
      <AnimatePresence>
        {activeFormDog !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="w-full max-w-md my-8"
              onClick={(e) => e.stopPropagation()} // Prevent accidental closing
            >
              <DogForm
                dog={activeFormDog === "new" ? null : activeFormDog}
                onSave={handleSaveDog}
                onCancel={() => setActiveFormDog(null)}
                onDelete={handleDeleteDog}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-[#B8863C]/40 text-[#F5EFE1] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 max-w-xs font-sans text-xs border-l-4 border-l-[#B8863C]"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer className="bg-slate-950/65 py-4 border-t border-slate-900 text-center text-[10px] font-mono uppercase tracking-widest text-slate-500">
        Pack Roster &bull; Dog Boarding Internal Staff Tool
      </footer>
    </div>
  );
}
