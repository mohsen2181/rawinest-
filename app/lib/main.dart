import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:google_fonts/google_fonts.dart';
import 'models/age_tier.dart';
import 'screens/home_screen.dart';

void main() {
  runApp(const HikayaKidsApp());
}

class HikayaKidsApp extends StatefulWidget {
  const HikayaKidsApp({super.key});

  @override
  State<HikayaKidsApp> createState() => _HikayaKidsAppState();
}

class _HikayaKidsAppState extends State<HikayaKidsApp> {
  AgeTier _activeTier = AgeTier.explorer;
  String _supportLanguage = 'en';

  @override
  Widget build(BuildContext context) {
    final baseTheme = ThemeData(
      colorSchemeSeed: _activeTier.seedColor,
      useMaterial3: true,
    );

    return MaterialApp(
      title: 'Hikaya Kids',
      debugShowCheckedModeBanner: false,
      theme: baseTheme.copyWith(
        textTheme: GoogleFonts.cairoTextTheme(baseTheme.textTheme),
      ),
      locale: Locale(_supportLanguage),
      supportedLocales: const [
        Locale('en'),
        Locale('fr'),
        Locale('de'),
        Locale('es'),
        Locale('ar'),
      ],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      home: HomeScreen(
        activeTier: _activeTier,
        supportLanguage: _supportLanguage,
        onTierChanged: (tier) => setState(() => _activeTier = tier),
        onSupportLanguageChanged: (lang) =>
            setState(() => _supportLanguage = lang),
      ),
    );
  }
}
