import type { ReactNode } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from './tema';
import { t } from './textos';
import { BotonVidrio } from './Vidrio';

type Props = {
  titulo: string;
  accion: string;
  alAceptar: () => void;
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
          <BotonVidrio texto={t.cancel} onPress={alCerrar} />
          <Text style={s.titulo} accessibilityRole="header" numberOfLines={1}>{titulo}</Text>
          <BotonVidrio texto={accion} onPress={alAceptar} tinte={color.acento} disabled={ocupado} />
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

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: color.fondo },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 16 },
  titulo: { flexShrink: 1, fontSize: 18, fontWeight: '600', color: color.texto },
  cuerpo: { paddingHorizontal: 20, paddingTop: 8 },
});
