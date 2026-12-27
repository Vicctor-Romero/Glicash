import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from './tema';
import { t } from './textos';
import { BotonVidrio } from './Vidrio';

type Props = {
  titulo: string;
  accion?: string; // sin acción, la hoja solo se lee y trae un botón para cerrarla
  alAceptar?: () => void;
  alCerrar: () => void;
  ocupado?: boolean;
  children: ReactNode;
};

export function Hoja({ titulo, accion, alAceptar, alCerrar, ocupado, children }: Props) {
  const margen = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={alCerrar}>
      <View style={s.pantalla}>
        <View style={[s.cabecera, Platform.OS === 'android' && { paddingTop: margen.top + 12 }]}>
          {accion !== undefined && <BotonVidrio texto={t.cancel} onPress={alCerrar} />}
          <Text style={s.titulo} accessibilityRole="header" numberOfLines={1}>{titulo}</Text>
          <BotonVidrio texto={accion ?? t.close} onPress={alAceptar ?? alCerrar} tinte={color.acento} disabled={ocupado} />
        </View>
        <ScrollView
          contentContainerStyle={[s.cuerpo, { paddingBottom: margen.bottom + 20 }]}
          keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

type OpcionProps = { texto: string; detalle?: string; elegida: boolean; onPress: () => void; disabled?: boolean };

/** Fila para elegir una opción de una lista. Va dentro de un View con accessibilityRole="radiogroup". */
export function Opcion({ texto, detalle, elegida, onPress, disabled }: OpcionProps) {
  return (
    <Pressable
      onPress={onPress} disabled={disabled}
      accessibilityRole="radio" accessibilityState={{ checked: elegida }}
      accessibilityLabel={detalle === undefined ? texto : `${texto}, ${detalle}`}
      style={[s.opcion, elegida && { backgroundColor: color.entradaFondo, borderColor: color.entrada }]}
    >
      <Text style={s.opcionTexto} numberOfLines={1}>{texto}</Text>
      {detalle !== undefined && <Text style={s.opcionDetalle}>{detalle}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: color.fondo },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 16 },
  titulo: { flexShrink: 1, fontSize: 18, fontWeight: '600', color: color.texto },
  cuerpo: { paddingHorizontal: 20, paddingTop: 8 },
  opcion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 14, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: color.borde, backgroundColor: color.tarjeta },
  opcionTexto: { flexShrink: 1, fontSize: 17, color: color.texto },
  opcionDetalle: { fontSize: 15, color: color.suave, fontVariant: ['tabular-nums'] },
});
