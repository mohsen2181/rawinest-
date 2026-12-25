import 'package:flutter/material.dart';
import '../models/age_tier.dart';
import '../models/story.dart';
import 'story_reader_screen.dart';

class HomeScreen extends StatelessWidget {
  final AgeTier activeTier;
  final String supportLanguage; // en | fr | de | es
  final ValueChanged<AgeTier> onTierChanged;
  final ValueChanged<String> onSupportLanguageChanged;

  const HomeScreen({
    super.key,
    required this.activeTier,
    required this.supportLanguage,
    required this.onTierChanged,
    required this.onSupportLanguageChanged,
  });

  static const _supportedLanguages = {
    'en': 'EN',
    'fr': 'FR',
    'de': 'DE',
    'es': 'ES',
  };

  @override
  Widget build(BuildContext context) {
    final sample = Story.sampleExplorer();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Hikaya Kids'),
        actions: [
          DropdownButtonHideUnderline(
            child: DropdownButton<String>(
              value: supportLanguage,
              onChanged: (val) {
                if (val != null) onSupportLanguageChanged(val);
              },
              items: _supportedLanguages.entries
                  .map((e) => DropdownMenuItem(value: e.key, child: Text(e.value)))
                  .toList(),
            ),
          ),
          const SizedBox(width: 8),
          IconButton(
            tooltip: 'Parents',
            icon: const Icon(Icons.lock_outline),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Parent PIN gate & dashboard coming next.'),
                ),
              );
            },
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Age Tier',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: AgeTier.values.map((tier) {
              return ChoiceChip(
                label: Text(tier.label),
                selected: tier == activeTier,
                onSelected: (_) => onTierChanged(tier),
              );
            }).toList(),
          ),
          const SizedBox(height: 24),
          Card(
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => StoryReaderScreen(
                      story: sample,
                      activeTier: activeTier,
                      supportLanguage: supportLanguage,
                    ),
                  ),
                );
              },
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Directionality(
                      textDirection: TextDirection.rtl,
                      child: Text(
                        sample.title(withTashkeel: activeTier.defaultTashkeel),
                        style: Theme.of(context).textTheme.headlineSmall,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      sample.localizedTitle(supportLanguage),
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: Colors.grey.shade700,
                          ),
                    ),
                    const SizedBox(height: 16),
                    const Align(
                      alignment: Alignment.centerRight,
                      child: FilledButton.icon(
                        onPressed: null,
                        icon: Icon(Icons.menu_book_rounded),
                        label: Text('Read Story'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
