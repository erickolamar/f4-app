// Rend les formulaires de saisie défilables (hauteur contrainte) et le sélecteur
// de date utilisable sur le web (champ date natif toujours visible).
const fs = require("fs");
const path = require("path");

const fichier = path.join(__dirname, "..", "src", "components", "ConsultationScreen.tsx");
let source = fs.readFileSync(fichier, "utf8");
const journal = [];

// 1. Conteneurs des formulaires : hauteur plein écran pour que le ScrollView défile.
const avantKav = source;
source = source.replace(
  /<KeyboardAvoidingView behavior=\{Platform\.OS === 'ios' \? 'padding' : undefined\}>/g,
  `<KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>`,
);
journal.push(`KeyboardAvoidingView contraints : ${(avantKav.match(/<KeyboardAvoidingView behavior/g) || []).length}`);

const avantScroll = source;
source = source.replace(
  /<ScrollView showsVerticalScrollIndicator=\{false\} keyboardShouldPersistTaps="handled">/g,
  `<ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">`,
);
journal.push(`ScrollView contraints : ${(avantScroll.match(/<ScrollView showsVerticalScrollIndicator=\{false\} keyboardShouldPersistTaps="handled">/g) || []).length}`);

// 2. Sur le web, le sélecteur de date est un vrai champ <input type="date">,
//    affiché en permanence : plus besoin de le faire apparaître.
const ancienBloc = `  return (
    <View style={{ marginBottom: Spacing.sm }}>
      {label && <Text style={dpf.label}>{label}</Text>}
      <TouchableOpacity style={dpf.btn} onPress={() => setShow(true)}>`;
const nouveauBloc = `  if (Platform.OS === 'web') {
    return (
      <View style={{ marginBottom: Spacing.sm }}>
        {label && <Text style={dpf.label}>{label}</Text>}
        <DateTimePicker value={date} mode="date" onChange={onPickerChange} />
      </View>
    );
  }

  return (
    <View style={{ marginBottom: Spacing.sm }}>
      {label && <Text style={dpf.label}>{label}</Text>}
      <TouchableOpacity style={dpf.btn} onPress={() => setShow(true)}>`;

if (source.includes(ancienBloc)) {
  source = source.replace(ancienBloc, nouveauBloc);
  journal.push("sélecteur de date web : permanent");
} else {
  journal.push("sélecteur de date web : MOTIF NON TROUVÉ");
}

fs.writeFileSync(fichier, source, "utf8");
console.log(journal.join("\n"));
