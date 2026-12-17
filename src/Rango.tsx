import { useState } from 'react';
import { CampoFecha } from './CampoFecha';
import { Hoja } from './Hoja';
import { t } from './textos';

type Props = { desde: string; hasta: string; alElegir: (desde: string, hasta: string) => void; alCerrar: () => void };

export function Rango({ desde: desde0, hasta: hasta0, alElegir, alCerrar }: Props) {
  const [desde, setDesde] = useState(desde0);
  const [hasta, setHasta] = useState(hasta0);
  return (
    <Hoja
      titulo={t.customTitle} accion={t.apply} alCerrar={alCerrar}
      alAceptar={() => (desde <= hasta ? alElegir(desde, hasta) : alElegir(hasta, desde))}
    >
      <CampoFecha etiqueta={t.from} fecha={desde} alCambiar={setDesde} />
      <CampoFecha etiqueta={t.to} fecha={hasta} alCambiar={setHasta} />
    </Hoja>
  );
}
