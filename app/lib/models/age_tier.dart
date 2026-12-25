import 'package:flutter/material.dart';

/// Adapts UI density, default tashkeel, and theme across ages 2 to 14.
enum AgeTier {
  sprout,    // Ages 2–5
  explorer,  // Ages 6–9
  navigator, // Ages 10–14
}

extension AgeTierConfig on AgeTier {
  String get id => name;

  String get label => switch (this) {
        AgeTier.sprout => 'Sprout (2–5)',
        AgeTier.explorer => 'Explorer (6–9)',
        AgeTier.navigator => 'Navigator (10–14)',
      };

  bool get defaultTashkeel => switch (this) {
        AgeTier.sprout => true,
        AgeTier.explorer => true,
        AgeTier.navigator => false,
      };

  double get arabicFontSize => switch (this) {
        AgeTier.sprout => 30,
        AgeTier.explorer => 26,
        AgeTier.navigator => 22,
      };

  Color get seedColor => switch (this) {
        AgeTier.sprout => const Color(0xFFFF8A65),    // Warm coral
        AgeTier.explorer => const Color(0xFF26A69A),  // Teal
        AgeTier.navigator => const Color(0xFF3949AB), // Indigo
      };

  static AgeTier fromAge(int age) {
    if (age <= 5) return AgeTier.sprout;
    if (age <= 9) return AgeTier.explorer;
    return AgeTier.navigator;
  }
}
