import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:google_fonts/google_fonts.dart';
import 'models/age_tier.dart';
import 'screens/home_screen.dart';

void main() {
  runApp(const RawiNestApp());
}

class RawiNestApp extends StatefulWidget {
  const RawiNestApp({super.key});

  @override
  State<RawiNestApp> createState() => _RawiNestAppState();
}

class _RawiNestAppState extends State<RawiNestApp> {
  AgeTier _activeTier = AgeTier.explorer;
  String _supportLanguage = 'en';

  @override
  Widget build(BuildContext context) {
    final baseTheme = ThemeData(
      colorSchemeSeed: _activeTier.seedColor,
      useMaterial3: true,
    );

    return MaterialApp(
      title: 'RawiNest',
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
