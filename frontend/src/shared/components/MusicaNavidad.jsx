// Música navideña con botón flotante para subir/bajar el volumen y silenciar.
// Misma temporada que la nieve. Los navegadores no dejan sonar audio sin que la persona
// toque la página: si lo bloquean, empieza con el primer clic o tecla.
import { useEffect, useRef, useState } from "react";
import { FiMusic, FiVolume2, FiVolumeX } from "react-icons/fi";
import { esTemporadaNavidena } from "./Nieve";
import "./MusicaNavidad.css";

const VOLUMEN_INICIAL = 15;
// localStorage: volumen y silencio se recuerdan. sessionStorage: la canción sigue donde iba al cambiar de página.
const leer = (almacen, clave) => { try { return window[almacen].getItem(clave); } catch { return null; } };
const guardar = (almacen, clave, valor) => { try { window[almacen].setItem(clave, valor); } catch { /* sin almacenamiento */ } };

export default function MusicaNavidad() {
  const activa = esTemporadaNavidena();
  const audioRef = useRef(null);
  const cajaRef = useRef(null);
  const [volumen, setVolumen] = useState(() => {
    const v = leer("localStorage", "musica_volumen");
    return v === null ? VOLUMEN_INICIAL : Number(v);
  });
  const [silencio, setSilencio] = useState(() => leer("localStorage", "musica_silencio") === "1");
  const [sonando, setSonando] = useState(false);
  const [abierto, setAbierto] = useState(false);

  const reproducir = () => audioRef.current?.play().catch(() => {});

  useEffect(() => {
    if (!activa) return;
    const audio = audioRef.current;
    const desde = Number(leer("sessionStorage", "musica_posicion"));
    if (desde) audio.currentTime = desde;
    const recordar = () => guardar("sessionStorage", "musica_posicion", audio.currentTime);
    const eventos = ["pointerdown", "keydown"];
    const quitar = () => eventos.forEach((e) => window.removeEventListener(e, alTocar, true));
    function alTocar() { audio.play().then(quitar).catch(() => {}); }
    eventos.forEach((e) => window.addEventListener(e, alTocar, true));
    reproducir();
    window.addEventListener("pagehide", recordar);
    return () => {
      recordar();
      quitar();
      audio.pause();
      window.removeEventListener("pagehide", recordar);
    };
  }, [activa]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volumen / 100;
    audioRef.current.muted = silencio;
    guardar("localStorage", "musica_volumen", volumen);
    guardar("localStorage", "musica_silencio", silencio ? "1" : "0");
  }, [volumen, silencio]);

  // En pantallas táctiles, tocar fuera cierra el control.
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => { if (!cajaRef.current.contains(e.target)) setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);

  if (!activa) return null;
  const callado = silencio || volumen === 0;

  return (
    <div
      ref={cajaRef}
      className={`musica${abierto ? " abierto" : ""}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setAbierto(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setAbierto(false)}
    >
      <audio
        ref={audioRef}
        src="/audio/navidad.mp3"
        loop
        preload="auto"
        onPlay={() => setSonando(true)}
        onPause={() => setSonando(false)}
      />
      <button
        type="button"
        className={`musica-boton${sonando && !callado ? " sonando" : ""}`}
        aria-label="Música navideña: control de volumen"
        aria-expanded={abierto}
        onClick={(e) => {
          reproducir();
          // Con ratón ya se abre al pasar encima; el clic solo alterna en táctil y teclado.
          setAbierto((a) => (e.nativeEvent.pointerType === "mouse" ? true : !a));
        }}
      >
        <FiMusic size={20} />
      </button>
      {abierto && (
        <div className="musica-panel">
          <button
            type="button"
            className="musica-silencio"
            aria-label={callado ? "Activar sonido" : "Silenciar"}
            title={callado ? "Activar sonido" : "Silenciar"}
            onClick={() => {
              if (volumen === 0) { setVolumen(VOLUMEN_INICIAL); setSilencio(false); }
              else setSilencio((s) => !s);
              reproducir();
            }}
          >
            {callado ? <FiVolumeX size={17} /> : <FiVolume2 size={17} />}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            aria-label="Volumen"
            value={silencio ? 0 : volumen}
            onChange={(e) => { setVolumen(Number(e.target.value)); setSilencio(false); reproducir(); }}
          />
          <span>{silencio ? 0 : volumen}%</span>
        </div>
      )}
    </div>
  );
}
