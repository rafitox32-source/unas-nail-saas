"use client";

import { useEffect, useRef, type RefObject } from "react";

const SELECTOR_FOCABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useTrampaFoco<T extends HTMLElement>(
  refDialogo: RefObject<T | null>,
  alCerrar: () => void,
) {
  const refAlCerrar = useRef(alCerrar);

  useEffect(() => {
    refAlCerrar.current = alCerrar;
  }, [alCerrar]);

  useEffect(() => {
    const dialogo = refDialogo.current;
    if (!dialogo) return;
    const elementoDialogo = dialogo;

    const elementoAnterior = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    elementoDialogo.focus();

    function manejarTeclado(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        refAlCerrar.current();
        return;
      }

      if (evento.key !== "Tab") return;

      const elementosFocables = Array.from(
        elementoDialogo.querySelectorAll<HTMLElement>(SELECTOR_FOCABLE),
      ).filter(
        (elemento) =>
          elemento.getAttribute("aria-hidden") !== "true" &&
          elemento.getClientRects().length > 0,
      );

      if (elementosFocables.length === 0) {
        evento.preventDefault();
        elementoDialogo.focus();
        return;
      }

      const primero = elementosFocables[0];
      const ultimo = elementosFocables[elementosFocables.length - 1];
      const focoActual = document.activeElement;

      if (
        evento.shiftKey &&
        (focoActual === primero ||
          focoActual === elementoDialogo ||
          !elementoDialogo.contains(focoActual))
      ) {
        evento.preventDefault();
        ultimo.focus();
      } else if (
        !evento.shiftKey &&
        (focoActual === ultimo ||
          focoActual === elementoDialogo ||
          !elementoDialogo.contains(focoActual))
      ) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", manejarTeclado);
    return () => {
      document.removeEventListener("keydown", manejarTeclado);
      document.body.style.overflow = overflowAnterior;
      if (elementoAnterior?.isConnected) elementoAnterior.focus();
    };
  }, [refDialogo]);
}
