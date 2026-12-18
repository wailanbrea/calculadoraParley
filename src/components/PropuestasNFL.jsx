import React from 'react';

// Propuestas NFL — módulo nuevo. Placeholder inicial: la lógica de propuestas
// (líneas, parleys y comparación entre casas) se agregará sobre esta base.
// Colores tomados de las variables del tema claro de la app (index.css).
const styles = {
  page: { padding: '1.5rem', color: 'var(--text-main)' },
  header: { display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' },
  icon: { fontSize: '2rem' },
  title: { margin: 0, fontSize: '1.4rem', color: 'var(--text-main)' },
  subtitle: { margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' },
  card: {
    background: 'var(--bg-glass)',
    border: '1px solid var(--border-glass)',
    borderRadius: '12px',
    boxShadow: 'var(--shadow-premium)',
    padding: '1.5rem',
    maxWidth: '720px'
  },
  cardTitle: { margin: 0, color: 'var(--text-main)', fontSize: '1.05rem' },
  cardText: { color: 'var(--text-muted)', marginTop: '0.5rem', lineHeight: 1.5 }
};

export default function PropuestasNFL() {
  return (
    <section style={styles.page}>
      <header style={styles.header}>
        <span style={styles.icon}>🏈</span>
        <div>
          <h2 style={styles.title}>Propuestas NFL</h2>
          <p style={styles.subtitle}>
            Propuestas y comparador de líneas de la NFL (American Football).
          </p>
        </div>
      </header>

      <div style={styles.card}>
        <h3 style={styles.cardTitle}>🚧 Módulo en construcción</h3>
        <p style={styles.cardText}>
          El menú ya está disponible. Aquí se construirán las propuestas NFL:
          marcadores, líneas (spread/total), comparación entre casas e
          integración con la calculadora de parleys.
        </p>
      </div>
    </section>
  );
}