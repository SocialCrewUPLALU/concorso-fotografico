import { useState, useEffect } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, db, collection, getDocs, doc, getDoc, setDoc, serverTimestamp } from '../firebase/config';
import { CheckCircle, AlertCircle, Send, LogIn } from 'lucide-react';

const THEMES = ["Edifici / Costruzioni", "Natura", "Luce", "Gioia", "Strade / Sentieri"];

export default function Vote() {
  const [user, setUser] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [selections, setSelections] = useState({}); // { themeName: [photoId1, photoId2, photoId3] }
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Controlla se ha già votato
        const voteDoc = await getDoc(doc(db, "votes", currentUser.uid));
        if (voteDoc.exists()) {
          setHasVoted(true);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    async function fetchPhotos() {
      const snap = await getDocs(collection(db, "photos"));
      setPhotos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
    fetchPhotos();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Errore durante l'accesso con Google:", error);
      alert("Impossibile completare l'accesso. Riprova.");
    }
  };

  const handleSelectPhoto = (theme, photoId) => {
    if (hasVoted) return;
    const currentThemeSelections = selections[theme] || [];

    if (currentThemeSelections.includes(photoId)) {
      setSelections({
        ...selections,
        [theme]: currentThemeSelections.filter(id => id !== photoId)
      });
    } else {
      if (currentThemeSelections.length >= 3) {
        alert("Puoi selezionare al massimo 3 fotografie per questo tema.");
        return;
      }
      const allSelected = Object.values(selections).flat();
      if (allSelected.includes(photoId)) {
        alert("Hai già selezionato questa fotografia in un altro tema.");
        return;
      }
      setSelections({
        ...selections,
        [theme]: [...currentThemeSelections, photoId]
      });
    }
  };

  const getTotalSelectedCount = () => {
    return Object.values(selections).flat().length;
  };

  const handleSubmitVote = async () => {
    if (!user) {
      alert("Devi effettuare l'accesso con Google per votare.");
      return;
    }

    for (const theme of THEMES) {
      const count = (selections[theme] || []).length;
      if (count !== 3) {
        alert(`Devi selezionare esattamente 3 fotografie per il tema: ${theme}`);
        return;
      }
    }

    if (!confirm("Attenzione: una volta confermato, il voto è DEFINITIVO e non potrà più essere modificato. Vuoi procedere?")) {
      return;
    }

    setSubmitting(true);
    try {
      const allSelectedPhotos = Object.values(selections).flat();

      await setDoc(doc(db, "votes", user.uid), {
        userId: user.uid,
        userName: user.displayName || "Utente Google",
        userEmail: user.email || "",
        selectedPhotos: allSelectedPhotos,
        createdAt: serverTimestamp()
      });

      setHasVoted(true);
      alert("Voto registrato con successo e in modo definitivo!");
    } catch (error) {
      console.error("Errore nell'invio del voto:", error);
      alert("Errore durante l'invio del voto. Assicurati di non aver già votato.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20 font-mono text-[#5C5046]">
        Verifica stato in corso...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="vintage-card p-8 text-center">
          <AlertCircle className="h-12 w-12 text-[#B45309] mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-[#2C2623]">Accesso Richiesto</h2>
          <p className="text-[#5C5046] mt-2 text-sm mb-6">
            Per accedere all'area di votazione è necessario effettuare l'accesso con il proprio account Google.
          </p>
          <button
            onClick={handleLogin}
            className="inline-flex items-center justify-center gap-2 bg-[#2C2623] text-[#F4EFE6] px-6 py-3 font-bold uppercase tracking-wider text-sm hover:bg-[#B45309] transition vintage-btn cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Accedi con Google</span>
          </button>
        </div>
      </div>
    );
  }

  if (hasVoted) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="vintage-card p-8 text-center">
          <CheckCircle className="h-16 w-16 text-[#3F6258] mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-[#2C2623]">Hai già votato!</h2>
          <p className="text-[#5C5046] mt-2 text-sm">
            Il tuo voto è stato registrato con successo. Come da regolamento, il voto è definitivo e non può essere modificato.
          </p>
        </div>
      </div>
    );
  }

  const totalSelected = getTotalSelectedCount();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Banner Intestazione Votazione Vintage */}
      <div className="vintage-card bg-[#2C2623] text-[#F4EFE6] p-6 mb-10 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <span className="inline-block text-xs font-mono uppercase tracking-widest text-[#FDE68A] mb-1">
            Scheda di Voto Ufficiale
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-black">Esprimi le tue preferenze</h1>
          <p className="text-black text-sm mt-1 italic">
            Seleziona 3 fotografie per ciascuno dei 5 temi (Totale: 15 foto). Le opere sono presentate in forma anonima.
          </p>
        </div>
        <div className="bg-[#FFFDF8] text-[#2C2623] border-2 border-[#2C2623] px-5 py-3 text-center shrink-0">
          <span className="block text-2xl font-extrabold font-mono">{totalSelected} / 15</span>
          <span className="text-xs font-mono uppercase text-[#5C5046]">Selezionate</span>
        </div>
      </div>

      {/* Sezioni per Tema */}
      {THEMES.map(theme => {
        const themePhotos = photos.filter(p => p.theme === theme);
        const selectedInTheme = selections[theme] || [];

        return (
          <div key={theme} className="mb-12 vintage-card p-6">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-6 border-b-2 border-[#2C2623] pb-4">
              <h2 className="text-xl font-bold text-[#2C2623] uppercase tracking-wide">{theme}</h2>
              <span
                className={`text-xs font-mono font-bold uppercase px-3 py-1 border border-[#2C2623] ${
                  selectedInTheme.length === 3
                    ? 'bg-[#3F6258] text-[#F4EFE6]'
                    : 'bg-[#EAE0D5] text-[#2C2623]'
                }`}
              >
                Selezionate: {selectedInTheme.length} / 3
              </span>
            </div>

            {themePhotos.length === 0 ? (
              <p className="text-[#5C5046] text-sm italic">Nessuna foto disponibile per questo tema.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {themePhotos.map(photo => {
                  const isSelected = selectedInTheme.includes(photo.id);
                  return (
                    <div
                      key={photo.id}
                      onClick={() => handleSelectPhoto(theme, photo.id)}
                      className={`vintage-polaroid cursor-pointer relative flex flex-col justify-between ${
                        isSelected
                          ? 'ring-4 ring-[#B45309] border-[#B45309] bg-[#FEF9EC]'
                          : ''
                      }`}
                    >
                      <div>
                        <div className="h-44 bg-[#EAE0D5] border border-[#D6CCC2] overflow-hidden">
                          {photo.imageUrl ? (
                            <img
                              src={photo.imageUrl}
                              alt={photo.title}
                              className="w-full h-full object-cover sepia-[0.15]"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-mono text-xs text-[#5C5046]">
                              Nessuna immagine
                            </div>
                          )}
                        </div>
                        <div className="pt-3 px-0.5">
                          <h4 className="font-bold text-[#2C2623] text-sm truncate">{photo.title}</h4>
                        </div>
                      </div>

                      {isSelected && (
                        <div className="mt-2 inline-flex items-center gap-1 text-xs font-mono font-bold uppercase text-[#B45309]">
                          <CheckCircle className="h-4 w-4" />
                          <span>Scelta</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Pulsante Conferma Voto */}
      <div className="sticky bottom-6 text-center">
        <button
          onClick={handleSubmitVote}
          disabled={submitting || totalSelected !== 15}
          className={`px-8 py-4 font-bold text-base uppercase tracking-wider flex items-center mx-auto ${
            totalSelected === 15
              ? 'bg-[#B45309] text-[#F4EFE6] hover:bg-[#92400E] vintage-btn cursor-pointer'
              : 'bg-[#EAE0D5] text-[#8C7F73] border-2 border-[#8C7F73] cursor-not-allowed'
          }`}
        >
          <Send className="mr-2 h-5 w-5" />
          {submitting ? "Invio in corso..." : "Conferma e Invia Voto Definitivo"}
        </button>
      </div>
    </div>
  );
}
