/**
 * Componente raíz del microfrontend Pokedex (el módulo que el host consume como
 * `import('Pokedex/PokedexApp')`).
 *
 * Demuestra:
 *  - Consumo de la API compartida (`fetchPokemonPage`, búsqueda) desde @demo/shared.
 *  - Emisión de eventos al bus compartido (`pokemon:selected`) → el host (otro
 *    bundle) reacciona en vivo.
 *  - Uso del store global compartido (favoritos) → cualquier otro MFE ve el cambio.
 *
 * Importante: NO incluye su propio NavigationContainer. Cuando va embebido, el
 * contexto de navegación lo provee el host.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  emit,
  fetchPokemonDetail,
  fetchPokemonPage,
  artworkFor,
  useAppStore,
  colors,
  spacing,
  radius,
  typography,
  type PokemonListItem,
} from '@demo/shared';

export default function PokedexApp() {
  const [items, setItems] = useState<PokemonListItem[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResult, setSearchResult] = useState<PokemonListItem | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Guarda SÍNCRONA contra llamadas concurrentes. El estado `loading` es
  // asíncrono, así que dos invocaciones casi simultáneas (p.ej. el doble-invoke
  // de efectos de StrictMode en dev) lo esquivan; un ref se actualiza al instante.
  const inFlight = useRef(false);

  const loadMore = useCallback(async () => {
    if (inFlight.current || nextOffset === null) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const page = await fetchPokemonPage(nextOffset, 30);
      // Dedupe por id por si una página se solapa con la anterior.
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((it) => !seen.has(it.id))];
      });
      setNextOffset(page.nextOffset);
    } catch (e) {
      console.error('[Pokedex] error cargando página', e);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [nextOffset]);

  useEffect(() => {
    loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSearch = useCallback(async () => {
    const q = query.trim().toLowerCase();
    setSearchError(null);
    setSearchResult(null);
    if (!q) return;
    try {
      const detail = await fetchPokemonDetail(q);
      setSearchResult({
        id: detail.id,
        name: detail.name,
        artworkUrl: artworkFor(detail.id),
      });
    } catch {
      setSearchError(`No se encontró "${q}"`);
    }
  }, [query]);

  const data = searchResult ? [searchResult] : items;

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Busca un Pokémon (nombre o id)…"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={runSearch}
          autoCapitalize="none"
          returnKeyType="search"
        />
        {searchResult || searchError ? (
          <Pressable
            style={styles.clearBtn}
            onPress={() => {
              setQuery('');
              setSearchResult(null);
              setSearchError(null);
            }}
          >
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        ) : null}
      </View>

      {searchError ? <Text style={styles.error}>{searchError}</Text> : null}

      <FlatList
        data={data}
        keyExtractor={(it) => String(it.id)}
        renderItem={({ item }) => <PokemonRow item={item} />}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.listContent}
        onEndReached={searchResult ? undefined : loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loading ? (
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: spacing.lg }}
            />
          ) : null
        }
      />
    </View>
  );
}

function PokemonRow({ item }: { item: PokemonListItem }) {
  // Lee del store compartido (singleton MF): el estado de favorito es global.
  const isFav = useAppStore((s) => s.isFavorite(item.id));
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const onPress = () => {
    // Guarda como "seleccionado" en el store y avisa al host por el bus.
    useAppStore.getState().setSelected(item);
    emit('pokemon:selected', { id: item.id, name: item.name });
  };

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Pressable
        style={styles.favBtn}
        hitSlop={8}
        onPress={() => toggleFavorite(item)}
      >
        <Text style={styles.favIcon}>{isFav ? '★' : '☆'}</Text>
      </Pressable>
      <Image source={{ uri: item.artworkUrl }} style={styles.artwork} />
      <Text style={styles.id}>#{String(item.id).padStart(3, '0')}</Text>
      <Text style={styles.name}>{item.name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: { color: colors.text, fontSize: 16 },
  error: {
    color: colors.error,
    textAlign: 'center',
    paddingBottom: spacing.sm,
  },
  listContent: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xl },
  column: { gap: spacing.sm, paddingHorizontal: spacing.xs },
  card: {
    flex: 1,
    margin: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  favBtn: { position: 'absolute', top: spacing.sm, right: spacing.sm, zIndex: 1 },
  favIcon: { fontSize: 20, color: colors.accent },
  artwork: { width: 110, height: 110 },
  id: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  name: {
    ...typography.heading,
    color: colors.text,
    textTransform: 'capitalize',
  },
});
