import 'package:flutter/material.dart';
import '../models/age_tier.dart';
import '../models/story.dart';

class StoryReaderScreen extends StatefulWidget {
  final Story story;
  final AgeTier activeTier;
  final String supportLanguage;

  const StoryReaderScreen({
    super.key,
    required this.story,
    required this.activeTier,
    required this.supportLanguage,
  });

  @override
  State<StoryReaderScreen> createState() => _StoryReaderScreenState();
}

class _StoryReaderScreenState extends State<StoryReaderScreen> {
  late bool _showTashkeel;
  int _sceneIndex = 0;

  @override
  void initState() {
    super.initState();
    _showTashkeel = widget.activeTier.defaultTashkeel;
  }

  void _showWordSheet(GlossaryWord word) {
    showModalBottomSheet<void>(
      context: context,
      builder: (_) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Directionality(
              textDirection: TextDirection.rtl,
              child: Text(
                word.wordAr,
                style: const TextStyle(fontSize: 32, fontWeight: FontWeight.bold),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              '${widget.supportLanguage.toUpperCase()}: ${word.translate(widget.supportLanguage)}',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 16),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              alignment: WrapAlignment.center,
              children: ['en', 'fr', 'de', 'es'].map((code) {
                return Chip(
                  label: Text('${code.toUpperCase()}: ${word.translate(code)}'),
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scene = widget.story.scenes[_sceneIndex];
    final isFirst = _sceneIndex == 0;
    final isLast = _sceneIndex == widget.story.scenes.length - 1;

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.story.localizedTitle(widget.supportLanguage)),
        actions: [
          Row(
            children: [
              const Text('تشكيل'),
              Switch(
                value: _showTashkeel,
                onChanged: (v) => setState(() => _showTashkeel = v),
              ),
            ],
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Directionality(
                      textDirection: TextDirection.rtl,
                      child: Text(
                        scene.text(withTashkeel: _showTashkeel),
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: widget.activeTier.arabicFontSize,
                          height: 1.9,
                        ),
                      ),
                    ),
                    const SizedBox(height: 28),
                    Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      alignment: WrapAlignment.center,
                      children: scene.glossary
                          .map(
                            (word) => ActionChip(
                              label: Text(
                                word.wordAr,
                                style: const TextStyle(fontSize: 18),
                              ),
                              onPressed: () => _showWordSheet(word),
                            ),
                          )
                          .toList(),
                    ),
                  ],
                ),
              ),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                OutlinedButton(
                  onPressed: isFirst ? null : () => setState(() => _sceneIndex--),
                  child: const Text('Back'),
                ),
                Text('${_sceneIndex + 1} / ${widget.story.scenes.length}'),
                FilledButton(
                  onPressed: isLast ? null : () => setState(() => _sceneIndex++),
                  child: const Text('Next'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
