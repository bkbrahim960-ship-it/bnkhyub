import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  AmbientPalette,
  BRAND_PALETTE,
  extractPalette,
} from "@/lib/ambientPalette";

interface AmbientContextType {
  ambientColor: string;
  /** Image ambiante effective (aperçu carte sinon base de la page) */
  ambientImage: string | null;
  ambientVideo: string | null;
  /** Palette extraite de l'image ambiante (3 couleurs vibrantes) */
  palette: AmbientPalette;
  setAmbientColor: (color: string) => void;
  /** Définit l'image ambiante de la page (film/série affiché) */
  setAmbientImage: (image: string | null) => void;
  setAmbientBase: (image: string | null) => void;
  /** Aperçu temporaire (survol / focus / appui sur une carte) */
  previewAmbient: (image: string | null, owner?: string) => void;
  setAmbientVideo: (video: string | null) => void;
}

const AmbientContext = createContext<AmbientContextType | undefined>(undefined);

export const AmbientProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ambientColor, setAmbientColorState] = useState("hsla(312, 69%, 45%, 0.4)");
  const [baseImage, setBaseImage] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ src: string; by: string } | null>(null);
  const [ambientVideo, setAmbientVideo] = useState<string | null>(null);
  const [palette, setPalette] = useState<AmbientPalette>(BRAND_PALETTE);

  const ambientImage = preview?.src ?? baseImage;
  const requestIdRef = useRef(0);

  const updateColor = useCallback((color: string) => {
    setAmbientColorState(color);
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty("--ambient-color", color);
    }
  }, []);

  const setAmbientBase = useCallback((image: string | null) => {
    setBaseImage(image);
  }, []);

  const setAmbientImage = setAmbientBase;

  const previewAmbient = useCallback((image: string | null, owner?: string) => {
    setPreview((current) => {
      if (image === null) {
        // Seul le propriétaire de l'aperçu courant peut l'annuler
        if (owner && current && current.by !== owner) return current;
        return null;
      }
      return { src: image, by: owner ?? "global" };
    });
  }, []);

  // Extrait la palette de l'image ambiante courante (avec protection contre les courses)
  useEffect(() => {
    const requestId = ++requestIdRef.current;

    if (!ambientImage) {
      setPalette(BRAND_PALETTE);
      return;
    }

    let alive = true;
    extractPalette(ambientImage).then((next) => {
      if (alive && requestId === requestIdRef.current) {
        setPalette(next);
      }
    });

    return () => {
      alive = false;
    };
  }, [ambientImage]);

  // Expose la palette en variables CSS (pour les surfaces en verre)
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.style.setProperty("--ambient-1", palette.rgb[0]);
    root.style.setProperty("--ambient-2", palette.rgb[1]);
    root.style.setProperty("--ambient-3", palette.rgb[2]);
    root.style.setProperty("--ambient-hex-1", palette.hex[0]);
    root.style.setProperty("--ambient-hex-2", palette.hex[1]);
    root.style.setProperty("--ambient-hex-3", palette.hex[2]);
  }, [palette]);

  const value = useMemo(
    () => ({
      ambientColor,
      ambientImage,
      ambientVideo,
      palette,
      setAmbientColor: updateColor,
      setAmbientImage,
      setAmbientBase,
      previewAmbient,
      setAmbientVideo,
    }),
    [
      ambientColor,
      ambientImage,
      ambientVideo,
      palette,
      updateColor,
      setAmbientImage,
      setAmbientBase,
      previewAmbient,
    ]
  );

  return <AmbientContext.Provider value={value}>{children}</AmbientContext.Provider>;
};

export const AmbientBackground: React.FC = () => {
  const { ambientImage, ambientVideo, palette } = useAmbient();
  const [c1, c2, c3] = palette.rgb;

  return (
    <div className="dynamic-bg-container" aria-hidden="true">
      {/* Fond profond */}
      <div className="ambient-base" />

      {/* Halos colorés issus de la palette du film */}
      <div className="ambient-color-layer" key={palette.key}>
        <div
          className="ambient-blob ambient-blob-1"
          style={{
            background: `radial-gradient(circle at 38% 38%, rgb(${c1} / 0.95) 0%, rgb(${c1} / 0) 68%)`,
          }}
        />
        <div
          className="ambient-blob ambient-blob-2"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgb(${c2} / 0.9) 0%, rgb(${c2} / 0) 68%)`,
          }}
        />
        <div
          className="ambient-blob ambient-blob-3"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgb(${c3} / 0.86) 0%, rgb(${c3} / 0) 70%)`,
          }}
        />
      </div>

      {/* Affiche / backdrop flouté = nappe de couleur derrière le verre */}
      {ambientVideo ? (
        <video src={ambientVideo} autoPlay loop muted playsInline className="ambient-video" />
      ) : ambientImage ? (
        <div
          key={ambientImage}
          className="ambient-poster-layer"
          style={{ backgroundImage: `url("${ambientImage}")` }}
        />
      ) : null}

      {/* Reflets, grain et vignettage = rendu verre dépoli */}
      <div className="ambient-veil" />
      <div className="ambient-sheen" />
      <div className="ambient-grain" />
      <div className="ambient-vignette" />
    </div>
  );
};

export const useAmbient = () => {
  const context = useContext(AmbientContext);
  if (!context) throw new Error("useAmbient must be used within AmbientProvider");
  return context;
};
