import { useState, useEffect, useMemo } from 'react';
import { db, collection, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from '../firebase/config';
import { PlusCircle, Shield, Trash2, Users, Trophy, FolderOpen, Filter } from 'lucide-react';

const THEMES = ["Edifici / Costruzioni", "Natura", "Luce", "Gioia", "Strade / Sentieri"];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("manage"); // "manage" | "ranking"
  const [selectedRankingTheme, setSelectedRankingTheme] = useState("Tutte"); // "Tutte" o uno dei temi
  const [photos, setPhotos] = useState([]);
  const [votes, setVotes] = useState([]);
  const [title, setTitle] = useState("");
  const [photographer, setPhotographer] = useState("");
  const [classGroup, setClassGroup] = useState("");
  const [theme, setTheme] = useState(THEMES[0]);
  const [description, setDescription] = useState("");
  const [imageBase64, setImageBase64] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    const photoSnap = await getDocs(collection(db, "photos"));
    setPhotos(photoSnap.docs.map(d => ({ id: d.id, ...d.data() })));

    try {
      const voteSnap = await getDocs(collection(db, "votes"));
      setVotes(voteSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Impossibile leggere i voti:", e);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchData();
    };
    loadData();
  }, []);

  // Calcolo reale dei voti per ogni foto basato sulle schede voto attive
  const photosWithRealVotes = useMemo(() => {
    const voteCounts = {};
    votes.forEach(voteDoc => {
      if (Array.isArray(voteDoc.selectedPhotos)) {
        voteDoc.selectedPhotos.forEach(photoId => {
          voteCounts[photoId] = (voteCounts[photoId] || 0) + 1;
        });
      }
    });

    return photos.map(p => ({
      ...p,
      realVotes: voteCounts[p.id] || 0
    }));
  }, [photos, votes]);

  // Foto suddivise per tema (per la gestione)
  const photosByTheme = useMemo(() => {
    return THEMES.reduce((acc, t) => {
      acc[t] = photosWithRealVotes.filter(p => p.theme === t);
      return acc;
    }, {});
  }, [photosWithRealVotes]);

  // Classifica filtrata in base alla tab selezionata (Generale o per Tema specifico)
  const filteredRankedPhotos = useMemo(() => {
    let list = photosWithRealVotes;
    if (selectedRankingTheme !== "Tutte") {
      list = list.filter(p => p.theme === selectedRankingTheme);
    }
    return [...list].sort((a, b) => b.realVotes - a.realVotes);
  }, [photosWithRealVotes, selectedRankingTheme]);

  // Compressione automatica immagine dal PC
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 1200;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.8);
        setImageBase64(compressedBase64);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Inserisci almeno il titolo della fotografia.");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "photos"), {
        title: title.trim(),
        photographer: photographer.trim() || "",
        classGroup: classGroup.trim() || "",
        theme: theme || "",
        description: description.trim() || "",
        imageUrl: imageBase64 || "",
        voteCount: 0,
        createdAt: serverTimestamp()
      });
      alert("Fotografia caricata con successo!");
      setTitle("");
      setPhotographer("");
      setClassGroup("");
      setDescription("");
      setImageBase64("");
      fetchData();
    } catch (error) {
      console.error("Errore nell'aggiunta della foto:", error);
      alert("Errore durante il salvataggio su Firestore.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePhoto = async (id) => {
    if (window.confirm("Sei sicuro di voler eliminare questa foto?")) {
      await deleteDoc(doc(db, "photos", id));
      fetchData();
    }
  };

  const handleDeleteVote = async (userId) => {
    if (window.confirm("Vuoi eliminare il voto di questo utente per permettergli di votare di nuovo?")) {
      await deleteDoc(doc(db, "votes", userId));
      alert("Voto eliminato con successo!");
      fetchData();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Intestazione e Navigazione Schede Interne */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div className="flex items-center space-x-3">
          <Shield className="h-8 w-8 text-indigo-600" />
          <h1 className="text-3xl font-bold text-slate-900">Area Amministratore</h1>
        </div>

        <div className="inline-flex bg-slate-100 p-1.5 rounded-xl">
          <button
            onClick={() => setActiveTab("manage")}
            className={`flex items-center px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === "manage" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FolderOpen className="w-4 h-4 mr-2" /> Gestione Foto e Voti
          </button>
          <button
            onClick={() => setActiveTab("ranking")}
            className={`flex items-center px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === "ranking" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Trophy className="w-4 h-4 mr-2" /> Classifiche ({photosWithRealVotes.length})
          </button>
        </div>
      </div>

      {/* SCHEDA 1: GESTIONE FOTO E VOTANTI */}
      {activeTab === "manage" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Caricamento Foto da PC */}
          <div className="vintage-card p-6 lg:col-span-1 h-fit">
            <h2 className="text-xl font-bold text-[#2C2623] mb-4 flex items-center uppercase tracking-wide">
              <PlusCircle className="mr-2 h-5 w-5 text-[#B45309]" /> Carica da PC
            </h2>

            <form onSubmit={handleAddPhoto} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#5C5046] uppercase mb-1 font-mono">
                  Titolo *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FFFDF8] border-2 border-[#2C2623] focus:outline-none focus:ring-2 focus:ring-[#B45309]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C5046] uppercase mb-1 font-mono">
                  Nome Fotografo (opzionale)
                </label>
                <input
                  type="text"
                  value={photographer}
                  onChange={e => setPhotographer(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FFFDF8] border-2 border-[#2C2623] focus:outline-none focus:ring-2 focus:ring-[#B45309]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C5046] uppercase mb-1 font-mono">
                  Classe Scolastica (opzionale)
                </label>
                <input
                  type="text"
                  value={classGroup}
                  onChange={e => setClassGroup(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FFFDF8] border-2 border-[#2C2623] focus:outline-none focus:ring-2 focus:ring-[#B45309]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C5046] uppercase mb-1 font-mono">
                  Tema (opzionale)
                </label>
                <select
                  value={theme}
                  onChange={e => setTheme(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FFFDF8] border-2 border-[#2C2623] focus:outline-none focus:ring-2 focus:ring-[#B45309]"
                >
                  <option value="">Nessun tema</option>
                  {THEMES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C5046] uppercase mb-1 font-mono">
                  Seleziona Immagine dal PC (opzionale)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full px-3 py-2 bg-[#FFFDF8] border-2 border-[#2C2623] text-sm file:mr-4 file:py-1.5 file:px-3 file:border-2 file:border-[#2C2623] file:text-xs file:font-bold file:uppercase file:bg-[#EAE0D5] file:text-[#2C2623] hover:file:bg-[#D6CCC2] file:cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C5046] uppercase mb-1 font-mono">
                  Descrizione (opzionale)
                </label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FFFDF8] border-2 border-[#2C2623] focus:outline-none focus:ring-2 focus:ring-[#B45309]"
                  rows="2"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#2C2623] text-[#F4EFE6] py-3 font-bold uppercase tracking-wider hover:bg-[#B45309] transition vintage-btn cursor-pointer"
              >
                {loading ? "Caricamento in corso..." : "Carica Fotografia"}
              </button>
            </form>
          </div>

          {/* Colonna Destra: Foto per Tema + Situazione Votanti */}
          <div className="lg:col-span-2 space-y-8">
            {/* Elenco Foto Suddivise per Tema */}
            <div className="vintage-card p-6">
              <h2 className="text-xl font-bold text-[#2C2623] mb-6 uppercase tracking-wide">
                Foto Caricate per Tema ({photos.length} totali)
              </h2>

              <div className="space-y-6">
                {THEMES.map(themeName => {
                  const themePhotos = photosByTheme[themeName] || [];
                  return (
                    <div key={themeName} className="border-2 border-[#2C2623] bg-[#FFFDF8]">
                      <div className="bg-[#EAE0D5] px-4 py-2.5 flex justify-between items-center border-b-2 border-[#2C2623]">
                        <span className="font-bold text-[#2C2623] text-sm uppercase font-mono">{themeName}</span>
                        <span className="text-xs font-bold bg-[#2C2623] text-[#F4EFE6] px-2.5 py-0.5 font-mono">
                          {themePhotos.length} foto
                        </span>
                      </div>

                      {themePhotos.length === 0 ? (
                        <p className="p-4 text-xs italic text-[#5C5046]">Nessuna foto caricata in questo tema.</p>
                      ) : (
                        <table className="w-full text-left border-collapse">
                          <tbody>
                            {themePhotos.map(p => (
                              <tr key={p.id} className="border-b border-[#D6CCC2] last:border-b-0 hover:bg-[#F4EFE6] text-sm">
                                <td className="p-3 w-14">
                                  {p.imageUrl ? (
                                    <img src={p.imageUrl} alt={p.title} className="w-10 h-10 object-cover border border-[#2C2623] sepia-[0.15]" />
                                  ) : (
                                    <div className="w-10 h-10 bg-[#EAE0D5] border border-[#2C2623] flex items-center justify-center text-[10px] font-mono text-[#5C5046]">N/A</div>
                                  )}
                                </td>
                                <td className="p-3 font-bold text-[#2C2623]">{p.title}</td>
                                <td className="p-3 text-[#5C5046]">{p.photographer || "—"}</td>
                                <td className="p-3 text-center font-bold font-mono text-[#B45309]">{p.realVotes} voti</td>
                                <td className="p-3 text-right">
                                  <button onClick={() => handleDeletePhoto(p.id)} className="text-red-700 hover:text-red-900 p-1 cursor-pointer">
                                    <Trash2 size={17} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Situazione Voti Utenti con Nome Google + UID */}
            <div className="vintage-card p-6">
              <h2 className="text-xl font-bold text-[#2C2623] mb-4 flex items-center uppercase tracking-wide">
                <Users className="mr-2 h-5 w-5 text-[#B45309]" /> Situazione Voti Utenti ({votes.length} votanti)
              </h2>

              <div className="overflow-x-auto max-h-80 overflow-y-auto border-2 border-[#2C2623]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-[#2C2623] text-xs uppercase text-[#2C2623] bg-[#EAE0D5] font-mono sticky top-0">
                      <th className="p-3">Utente Google</th>
                      <th className="p-3">UID Utente</th>
                      <th className="p-3 text-center">Voti</th>
                      <th className="p-3 text-center">Azioni</th>
                    </tr>
                  </thead>
                  <tbody>
                    {votes.map(v => (
                      <tr key={v.id} className="border-b border-[#D6CCC2] hover:bg-[#F4EFE6] text-sm">
                        <td className="p-3">
                          <div className="font-bold text-[#2C2623]">{v.userName || "Nome non registrato"}</div>
                          {v.userEmail && <div className="text-xs text-[#5C5046]">{v.userEmail}</div>}
                        </td>
                        <td className="p-3 font-mono text-xs text-[#5C5046]">{v.id}</td>
                        <td className="p-3 text-center font-bold font-mono text-[#B45309]">
                          {v.selectedPhotos?.length || 0} / 15
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleDeleteVote(v.id)}
                            className="bg-red-100 text-red-800 border border-[#2C2623] px-3 py-1 text-xs font-bold uppercase hover:bg-red-700 hover:text-white transition cursor-pointer font-mono"
                          >
                            Elimina Voto
                          </button>
                        </td>
                      </tr>
                    ))}
                    {votes.length === 0 && (
                      <tr>
                        <td colSpan="4" className="p-4 text-center italic text-[#5C5046] text-sm">
                          Nessun voto registrato finora.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDA 2: CLASSIFICHE (GENERALE E PER TEMA) */}
      {activeTab === "ranking" && (
        <div className="vintage-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#2C2623] flex items-center uppercase tracking-wide">
                <Trophy className="mr-2.5 h-6 w-6 text-[#B45309]" /> Classifiche Concorso
              </h2>
              <p className="text-sm italic text-[#5C5046] mt-1">
                Visualizza la classifica generale o filtra per ciascuno dei temi disponibili.
              </p>
            </div>
          </div>

          {/* Filtro Temi per le Classifiche */}
          <div className="mb-6 bg-[#EAE0D5] p-4 border-2 border-[#2C2623]">
            <div className="flex items-center space-x-2 text-xs font-bold text-[#2C2623] uppercase mb-3 font-mono">
              <Filter className="w-4 h-4 text-[#B45309]" /> <span>Seleziona Categoria Classifica</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedRankingTheme("Tutte")}
                className={`px-4 py-2 text-sm font-bold uppercase tracking-wider cursor-pointer vintage-btn ${
                  selectedRankingTheme === "Tutte"
                    ? "bg-[#2C2623] text-[#F4EFE6]"
                    : "bg-[#FFFDF8] text-[#2C2623] hover:bg-[#D6CCC2]"
                }`}
              >
                Classifica Generale
              </button>
              {THEMES.map(t => (
                <button
                  key={t}
                  onClick={() => setSelectedRankingTheme(t)}
                  className={`px-4 py-2 text-sm font-bold uppercase tracking-wider cursor-pointer vintage-btn ${
                    selectedRankingTheme === t
                      ? "bg-[#2C2623] text-[#F4EFE6]"
                      : "bg-[#FFFDF8] text-[#2C2623] hover:bg-[#D6CCC2]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Tabella Classifica Filtrata */}
          <div className="overflow-x-auto border-2 border-[#2C2623]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-[#2C2623] text-xs uppercase text-[#2C2623] bg-[#EAE0D5] font-mono">
                  <th className="p-4 w-16 text-center">Pos.</th>
                  <th className="p-4 w-20">Foto</th>
                  <th className="p-4">Titolo Opera</th>
                  <th className="p-4">Fotografo</th>
                  <th className="p-4">Tema</th>
                  <th className="p-4 text-center">Voti Ricevuti</th>
                </tr>
              </thead>
              <tbody>
                {filteredRankedPhotos.map((photo, index) => (
                  <tr key={photo.id} className="border-b border-[#D6CCC2] hover:bg-[#F4EFE6] transition">
                    <td className="p-4 text-center font-bold font-mono">
                      {index === 0 && <span className="inline-block w-8 h-8 leading-8 border-2 border-[#2C2623] bg-[#FDE68A] text-[#2C2623]">1°</span>}
                      {index === 1 && <span className="inline-block w-8 h-8 leading-8 border-2 border-[#2C2623] bg-[#E5E7EB] text-[#2C2623]">2°</span>}
                      {index === 2 && <span className="inline-block w-8 h-8 leading-8 border-2 border-[#2C2623] bg-[#FDBA74] text-[#2C2623]">3°</span>}
                      {index > 2 && <span className="text-[#5C5046]">{index + 1}°</span>}
                    </td>
                    <td className="p-4">
                      {photo.imageUrl ? (
                        <img src={photo.imageUrl} alt={photo.title} className="w-14 h-14 object-cover border border-[#2C2623] sepia-[0.15]" />
                      ) : (
                        <div className="w-14 h-14 bg-[#EAE0D5] border border-[#2C2623] flex items-center justify-center text-[10px] font-mono text-[#5C5046]">N/A</div>
                      )}
                    </td>
                    <td className="p-4 font-bold text-[#2C2623]">{photo.title}</td>
                    <td className="p-4 text-[#5C5046]">
                      <div className="font-medium text-[#2C2623]">{photo.photographer || "—"}</div>
                      {photo.classGroup && <div className="text-xs text-[#5C5046]">Classe {photo.classGroup}</div>}
                    </td>
                    <td className="p-4">
                      {photo.theme ? (
                        <span className="text-xs font-bold font-mono uppercase bg-[#EAE0D5] text-[#2C2623] border border-[#2C2623] px-2.5 py-1">
                          {photo.theme}
                        </span>
                      ) : (
                        <span className="text-xs italic text-[#5C5046]">—</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span className="text-lg font-extrabold font-mono text-[#B45309]">{photo.realVotes}</span>
                    </td>
                  </tr>
                ))}
                {filteredRankedPhotos.length === 0 && (
                  <tr>
                    <td colSpan="6" className="p-8 text-center italic text-[#5C5046]">
                      Nessuna fotografia presente per questa categoria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}