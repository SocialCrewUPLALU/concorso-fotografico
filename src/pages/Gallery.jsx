import { useState, useEffect, useMemo } from 'react';
import { db, collection, getDocs } from '../firebase/config';

const THEMES = ["Tutti", "Edifici / Costruzioni", "Natura", "Luce", "Gioia", "Strade / Sentieri"];

export default function Gallery() {
  const [photos, setPhotos] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState("Tutti");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPhotos = async () => {
      try {
        const snap = await getDocs(collection(db, "photos"));
        setPhotos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error("Errore caricamento galleria:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPhotos();
  }, []);

  const filteredPhotos = useMemo(() => {
    if (selectedTheme === "Tutti") return photos;
    return photos.filter(p => p.theme === selectedTheme);
  }, [photos, selectedTheme]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Intestazione Vintage */}
      <div className="text-center mb-10">
        <span className="inline-block bg-[#2C2623] text-[#F4EFE6] text-xs tracking-widest uppercase px-4 py-1 mb-3 font-mono">
          Archivio Fotografico
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold text-[#2C2623] tracking-tight">
          Galleria del Concorso
        </h1>
        <p className="text-[#5C5046] mt-2 italic">
          Esplora gli scatti in gara, rigorosamente in forma anonima.
        </p>
      </div>

      {/* Solo Filtro per Tema */}
      <div className="flex flex-wrap justify-center gap-2 mb-12">
        {THEMES.map((theme) => {
          const isActive = selectedTheme === theme;
          return (
            <button
              key={theme}
              onClick={() => setSelectedTheme(theme)}
              className={`px-4 py-2 text-sm font-bold uppercase tracking-wider cursor-pointer vintage-btn ${
                isActive
                  ? "bg-[#2C2623] text-[#F4EFE6]"
                  : "bg-[#FFFDF8] text-[#2C2623] hover:bg-[#EAE0D5]"
              }`}
            >
              {theme}
            </button>
          );
        })}
      </div>

      {/* Griglia Foto stile Polaroid */}
      {loading ? (
        <div className="text-center py-16 text-lg font-mono text-[#5C5046]">
          Sviluppo pellicola in corso...
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="vintage-card p-12 text-center max-w-lg mx-auto">
          <p className="text-lg font-bold text-[#2C2623]">Nessuna foto presente in questa categoria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPhotos.map((photo) => (
            <div key={photo.id} className="vintage-polaroid flex flex-col">
              {photo.imageUrl ? (
                <img
                  src={photo.imageUrl}
                  alt={photo.title}
                  className="w-full h-64 object-cover border border-[#D6CCC2] sepia-[0.15]"
                />
              ) : (
                <div className="w-full h-64 bg-[#EAE0D5] flex items-center justify-center border border-[#D6CCC2] font-mono text-sm text-[#5C5046]">
                  Nessuna immagine
                </div>
              )}

              <div className="pt-4 px-1 flex-grow flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold text-[#2C2623] leading-snug">
                    {photo.title}
                  </h3>
                  {photo.description && (
                    <p className="text-sm text-[#5C5046] mt-2 italic line-clamp-3">
                      {photo.description}
                    </p>
                  )}
                </div>

                {photo.theme && (
                  <div className="mt-4">
                    <span className="inline-block text-xs font-mono uppercase tracking-wider px-2.5 py-1 bg-[#EAE0D5] text-[#2C2623] border border-[#2C2623]">
                      {photo.theme}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
