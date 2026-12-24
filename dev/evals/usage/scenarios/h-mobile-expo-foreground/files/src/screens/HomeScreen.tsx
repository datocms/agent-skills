import { FlatList, Text, View } from 'react-native';
import { useCatalog } from '../hooks/useCatalog';

export function HomeScreen() {
  const { loading, home, promos } = useCatalog();
  if (loading) return <Text>Loading...</Text>;
  return (
    <View>
      <Text>{home.headline}</Text>
      {promos.map((p: any) => (
        <Text key={p.id}>{p.title}</Text>
      ))}
      <FlatList data={home.spots} keyExtractor={(s) => s.id} renderItem={({ item }) => <Text>{item.name}: {item.tideNote}</Text>} />
    </View>
  );
}
