import { useState } from "react";
import InstalarApp from "../../../../shared/components/InstalarApp";
import Nieve from "../../../../shared/components/Nieve";
import MusicaNavidad from "../../../../shared/components/MusicaNavidad";
import { useNavigate } from "react-router-dom";
import { useRenacedAuth } from "../context/RenacedAuthContext";
import { FiArrowLeft } from "react-icons/fi";
import FlagIcon from "../../../../shared/components/FlagIcon";
import fotoRaquel from "../../../../assets/Dra Raquel Faradji.png";
import fotoPaloma from "../../../../assets/Dra. Paloma Almendares.png";
import "../../../../shared/pages/Login.css";

export default function RenacedLogin() {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [verPass, setVerPass]   = useState(false);
  const [error, setError]       = useState("");
  const [cargando, setCargando] = useState(false);
  const { login }               = useRenacedAuth();
  const navigate                = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      await login(email, password);
      navigate("/renaced/dashboard");
    } catch (err) {
      setError(err.response?.data?.error || "Error al iniciar sesión");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="login-page login-page-mx">
      <Nieve />
      <MusicaNavidad />
      <div className="login-aros" aria-hidden="true" />

      <div className="login-doctoras">
        <figure className="login-doctora login-doctora-izq">
          <img src={fotoRaquel} alt="Dra. Raquel Faradji" />
          <figcaption><strong>Dra. Raquel Faradji</strong><span>Equipo médico RENACED</span></figcaption>
        </figure>
        <figure className="login-doctora login-doctora-der">
          <img src={fotoPaloma} alt="Dra. Paloma Almeda" />
          <figcaption><strong>Dra. Paloma Almeda</strong><span>Equipo médico RENACED</span></figcaption>
        </figure>
      </div>

      <div className="login-card">
        <button type="button" className="btn-volver-inicio" onClick={() => navigate("/")}>
          <FiArrowLeft size={15} />
          Volver al inicio
        </button>

        <div className="login-header">
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <FlagIcon codigo="mx" size={36} />
          </div>
          <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 800, color: "#0f172a" }}>RENACED México</h1>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Registro Nacional de Diabetes
          </p>
        </div>

        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 14px", marginTop: 20, color: "#dc2626", fontSize: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ marginTop: 28 }}>
          <div className="form-group">
            <label>Usuario o correo electrónico</label>
            <input
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="usuario o correo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-group" style={{ marginTop: 16, position: "relative" }}>
            <label>Contraseña</label>
            <input
              type={verPass ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ paddingRight: 48 }}
            />
            <button
              type="button"
              onClick={() => setVerPass((v) => !v)}
              style={{ position: "absolute", right: 12, top: 34, background: "none", border: "none", cursor: "pointer", color: "#94a3b8", fontSize: 13 }}
            >
              {verPass ? "Ocultar" : "Ver"}
            </button>
          </div>

          <button
            type="submit"
            disabled={cargando}
            style={{
              width: "100%", marginTop: 24, padding: "13px", borderRadius: 10,
              background: cargando ? "#94a3b8" : "#1a4a7a", color: "#fff",
              border: "none", fontSize: 15, fontWeight: 700, cursor: cargando ? "default" : "pointer",
            }}
          >
            {cargando ? "Ingresando…" : "Ingresar al sistema"}
          </button>
        </form>

        <InstalarApp nombre="RENACED" />

        <p style={{ textAlign: "center", marginTop: 24, fontSize: 12, color: "#94a3b8" }}>
          RENACED · Registro Nacional de Diabetes · México
        </p>
      </div>
    </div>
  );
}
