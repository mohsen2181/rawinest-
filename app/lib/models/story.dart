import 'age_tier.dart';

class GlossaryWord {
  final String wordAr;
  final String lemma;
  final Map<String, String> translations; // keys: en, fr, de, es

  const GlossaryWord({
    required this.wordAr,
    required this.lemma,
    required this.translations,
  });

  String translate(String langCode) =>
      translations[langCode] ?? translations['en'] ?? wordAr;

  factory GlossaryWord.fromJson(Map<String, dynamic> json) => GlossaryWord(
        wordAr: json['word_ar'] as String,
        lemma: json['lemma'] as String? ?? '',
        translations: Map<String, String>.from(json['translations'] as Map),
      );
}

class StoryScene {
  final int sceneNumber;
  final String textArTashkeel;
  final String textArPlain;
  final String? audioUrl;
  final String? illustrationUrl;
  final List<GlossaryWord> glossary;

  const StoryScene({
    required this.sceneNumber,
    required this.textArTashkeel,
    required this.textArPlain,
    required this.glossary,
    this.audioUrl,
    this.illustrationUrl,
  });

  String text({required bool withTashkeel}) =>
      withTashkeel ? textArTashkeel : textArPlain;

  factory StoryScene.fromJson(Map<String, dynamic> json) => StoryScene(
        sceneNumber: json['scene_number'] as int,
        textArTashkeel: json['text_ar_tashkeel'] as String,
        textArPlain: json['text_ar_plain'] as String,
        audioUrl: json['audio_url'] as String?,
        illustrationUrl: json['illustration_url'] as String?,
        glossary: (json['glossary'] as List<dynamic>? ?? [])
            .map((e) => GlossaryWord.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class Story {
  final String storyId;
  final String titleArTashkeel;
  final String titleArPlain;
  final Map<String, String> titleTranslations;
  final AgeTier ageTier;
  final String topic;
  final List<StoryScene> scenes;

  const Story({
    required this.storyId,
    required this.titleArTashkeel,
    required this.titleArPlain,
    required this.titleTranslations,
    required this.ageTier,
    required this.topic,
    required this.scenes,
  });

  String title({required bool withTashkeel}) =>
      withTashkeel ? titleArTashkeel : titleArPlain;

  String localizedTitle(String langCode) =>
      titleTranslations[langCode] ?? titleTranslations['en'] ?? titleArPlain;

  /// Built-in sample story for instant local preview before connecting AWS.
  static Story sampleExplorer() => const Story(
        storyId: 'sample-star-sami',
        titleArTashkeel: 'النَّجْمُ الصَّغِيرُ سَامِي',
        titleArPlain: 'النجم الصغير سامي',
        titleTranslations: {
          'en': 'Little Star Sami',
          'fr': 'La petite étoile Sami',
          'de': 'Der kleine Stern Sami',
          'es': 'La pequeña estrella Sami',
        },
        ageTier: AgeTier.explorer,
        topic: 'space',
        scenes: [
          StoryScene(
            sceneNumber: 1,
            textArTashkeel:
                'فِي مَسَاءٍ هَادِئٍ، نَظَرَ سَامِي إِلَى السَّمَاءِ وَرَأَى نَجْمًا يَلْمَعُ بِقُوَّةٍ.',
            textArPlain:
                'في مساء هادئ، نظر سامي إلى السماء ورأى نجما يلمع بقوة.',
            glossary: [
              GlossaryWord(
                wordAr: 'مَسَاءٍ',
                lemma: 'مَسَاء',
                translations: {
                  'en': 'evening',
                  'fr': 'soir',
                  'de': 'Abend',
                  'es': 'tarde / noche',
                },
              ),
              GlossaryWord(
                wordAr: 'السَّمَاءِ',
                lemma: 'سَمَاء',
                translations: {
                  'en': 'sky',
                  'fr': 'ciel',
                  'de': 'Himmel',
                  'es': 'cielo',
                },
              ),
              GlossaryWord(
                wordAr: 'نَجْمًا',
                lemma: 'نَجْم',
                translations: {
                  'en': 'star',
                  'fr': 'étoile',
                  'de': 'Stern',
                  'es': 'estrella',
                },
              ),
            ],
          ),
          StoryScene(
            sceneNumber: 2,
            textArTashkeel:
                'قَالَ سَامِي لِأُمِّهِ: أُرِيدُ أَنْ أَكْتُبَ قِصَّةً عَنْ هَذَا النَّجْمِ الْجَمِيلِ!',
            textArPlain:
                'قال سامي لأمه: أريد أن أكتب قصة عن هذا النجم الجميل!',
            glossary: [
              GlossaryWord(
                wordAr: 'قِصَّةً',
                lemma: 'قِصَّة',
                translations: {
                  'en': 'story',
                  'fr': 'histoire',
                  'de': 'Geschichte',
                  'es': 'cuento / historia',
                },
              ),
              GlossaryWord(
                wordAr: 'الْجَمِيلِ',
                lemma: 'جَمِيل',
                translations: {
                  'en': 'beautiful',
                  'fr': 'beau / belle',
                  'de': 'schön',
                  'es': 'hermoso',
                },
              ),
            ],
          ),
        ],
      );
}
