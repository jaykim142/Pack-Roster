import React, { useState } from "react";
import { Database, Wifi, WifiOff, Settings, CheckCircle2, Copy, Eye, EyeOff } from "lucide-react";
import { isFirebaseConfigured, updateFirebaseConfigAtRuntime } from "../lib/firebase";
import firebaseConfig from "../firebase-applet-config.json";

export const FirebaseStatusBanner: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  // Form states to update the configuration
  const [apiKey, setApiKey] = useState(firebaseConfig.apiKey);
  const [authDomain, setAuthDomain] = useState(firebaseConfig.authDomain || "");
  const [projectId, setProjectId] = useState(firebaseConfig.projectId || "");
  const [storageBucket, setStorageBucket] = useState(firebaseConfig.storageBucket || "");
  const [messagingSenderId, setMessagingSenderId] = useState(firebaseConfig.messagingSenderId || "");
  const [appId, setAppId] = useState(firebaseConfig.appId || "");

  const isActive = isFirebaseConfigured();

  const handleCopyRules = (rulesType: "firestore" | "storage") => {
    const rules = rulesType === "firestore" 
      ? `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
    match /dogs/{dogId} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null;
      allow delete: if request.auth != null;
    }
  }
}`
      : `service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}`;

    navigator.clipboard.writeText(rules);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateFirebaseConfigAtRuntime({
      apiKey,
      authDomain,
      projectId,
      storageBucket,
      messagingSenderId,
      appId,
      firestoreDatabaseId: "(default)"
    });
  };

  return (
    <div id="firebase-status-banner" className="w-full bg-[#1B2A38] border-b border-[#B8863C]/20 text-xs px-4 py-2.5 font-sans flex flex-col md:flex-row items-center justify-between gap-3 text-slate-300">
      <div className="flex items-center gap-2">
        <Database className={`w-4.5 h-4.5 ${isActive ? "text-[#B8863C]" : "text-gray-400"}`} />
        <span>
          Database Mode:{" "}
          <strong className={isActive ? "text-emerald-400" : "text-[#B8863C]"}>
            {isActive ? "Real-time Cloud Firestore (Secure Auth)" : "Local Fallback (Persistence Sim)"}
          </strong>
        </span>
        {isActive ? (
          <span className="flex items-center gap-1 bg-emerald-950/55 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20 text-[10px] font-mono uppercase tracking-wider">
            <Wifi className="w-3 h-3" /> Live Sync
          </span>
        ) : (
          <span className="flex items-center gap-1 bg-amber-950/55 text-amber-400 px-1.5 py-0.5 rounded border border-amber-500/20 text-[10px] font-mono uppercase tracking-wider">
            <WifiOff className="w-3 h-3" /> Standalone
          </span>
        )}
      </div>

      <div className="flex items-center gap-4">
        {!isActive && (
          <span className="hidden lg:inline text-slate-400 text-[11px]">
            To run live cross-phone syncing, configure Firebase Console connection below.
          </span>
        )}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1 text-[#B8863C] hover:text-[#a37430] font-medium transition-colors cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          {isOpen ? "Hide Connection Guide" : "Firebase Settings & Guide"}
        </button>
      </div>

      {isOpen && (
        <div className="w-full mt-3 bg-slate-900 border border-[#B8863C]/20 p-4 rounded-lg space-y-4 animate-fadeIn md:col-span-2 text-left">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Guide Columns */}
            <div className="space-y-3">
              <h3 className="font-serif text-sm font-bold text-[#B8863C]">
                Manual Firebase Project Setup Guide
              </h3>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Since cloud container permission boundaries can limit auto-provisioning, you can connect this roster directly to your own Firebase project for secure live cross-device sync!
              </p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-400 text-[11px]">
                <li>
                  Create a Firebase project named <strong>Pack Roster</strong> in the{" "}
                  <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-[#B8863C] underline">
                    Firebase Console
                  </a>.
                </li>
                <li>
                  In <strong>Build &gt; Authentication</strong>, enable the <strong>Anonymous</strong> sign-in provider.
                </li>
                <li>
                  In <strong>Build &gt; Firestore Database</strong>, create a database and use the rule copy button below.
                </li>
                <li>
                  Add a <strong>Web App</strong>, copy the Firebase Config block, and paste it into the form on the right!
                </li>
              </ol>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => handleCopyRules("firestore")}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-2.5 py-1.5 rounded flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Copy className="w-3 h-3" />
                  {copied ? "Copied!" : "Copy Firestore Security Rules"}
                </button>
              </div>
            </div>

            {/* Config Form Column */}
            <form onSubmit={handleSave} className="space-y-3 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-6">
              <h3 className="font-serif text-sm font-bold text-[#B8863C] flex items-center justify-between">
                <span>Connect Your Custom Web App Config</span>
                <button
                  type="button"
                  onClick={() => setShowConfig(!showConfig)}
                  className="text-slate-400 hover:text-white"
                >
                  {showConfig ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </h3>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 font-mono block">PROJECT ID</label>
                  <input
                    type="text"
                    required
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    placeholder="pack-roster-123"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-mono block">API KEY</label>
                  <input
                    type={showConfig ? "text" : "password"}
                    required
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSyA..."
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-mono block">AUTH DOMAIN</label>
                  <input
                    type="text"
                    value={authDomain}
                    onChange={(e) => setAuthDomain(e.target.value)}
                    placeholder="project.firebaseapp.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-mono block">STORAGE BUCKET</label>
                  <input
                    type="text"
                    value={storageBucket}
                    onChange={(e) => setStorageBucket(e.target.value)}
                    placeholder="project.appspot.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-mono block">MESSAGING SENDER ID</label>
                  <input
                    type="text"
                    value={messagingSenderId}
                    onChange={(e) => setMessagingSenderId(e.target.value)}
                    placeholder="8123456789"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-mono block">APP ID</label>
                  <input
                    type="text"
                    value={appId}
                    onChange={(e) => setAppId(e.target.value)}
                    placeholder="1:8123:web:9a3bf"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                {firebaseConfig.apiKey !== "PLACEHOLDER_API_KEY" && (
                  <button
                    type="button"
                    onClick={() => {
                      updateFirebaseConfigAtRuntime({
                        apiKey: "PLACEHOLDER_API_KEY",
                        authDomain: "",
                        projectId: "",
                        storageBucket: "",
                        messagingSenderId: "",
                        appId: "",
                        firestoreDatabaseId: "(default)"
                      });
                    }}
                    className="bg-slate-800 hover:bg-red-950 hover:text-red-300 text-slate-400 px-3 py-1.5 rounded font-sans font-medium text-[11px] cursor-pointer"
                  >
                    Reset Connection
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-[#B8863C] hover:bg-[#a37430] text-white px-4 py-1.5 rounded font-sans font-medium text-[11px] cursor-pointer shadow-md"
                >
                  Connect & Sync
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
