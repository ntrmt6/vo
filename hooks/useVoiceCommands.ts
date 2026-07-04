'use client';

import { useCallback } from 'react';
import { VoiceCommand } from '@/types';

interface UseVoiceCommandsReturn {
  parseCommand: (transcript: string, customers?: string[]) => VoiceCommand;
}

// Banglish to Bangla keyword mapping for fuzzy command recognition
const banglishToBangla: { [key: string]: string[] } = {
  // Payment/Paid keywords
  'paid': ['পেইড', 'পরিশোধ'],
  'pay': ['পে', 'পরিশোধ'],
  'payment': ['পেমেন্ট', 'পরিশোধ'],
  'porishod': ['পরিশোধ'],
  'porishodh': ['পরিশোধ'],
  'done': ['হয়েছে', 'শেষ'],
  'clear': ['ক্লিয়ার', 'শোধ'],
  'diyeche': ['দিয়েছে'],
  'diche': ['দিছে'],
  'korche': ['করছে'],
  'koreche': ['করেছে'],
  'shod': ['শোধ'],
  'shodh': ['শোধ'],

  // Check/Balance keywords
  'baki': ['বাকি'],
  'baaki': ['বাকি'],
  'check': ['চেক', 'দেখ'],
  'balance': ['ব্যালেন্স', 'বাকি'],
  'koto': ['কত'],
  'kto': ['কত'],
  'dekho': ['দেখো'],
  'dekhao': ['দেখাও'],
  'hisab': ['হিসাব'],

  // Add/Bill keywords
  'add': ['যোগ', 'যুক্ত'],
  'bill': ['বিল'],
  'taka': ['টাকা'],
  'tk': ['টাকা'],
  'dhar': ['ধার'],
  'jog': ['যোগ'],
  'likho': ['লেখো'],
  'lekho': ['লেখো'],

  // Common words
  'er': ['এর'],
  'r': ['র'],
  'te': ['তে'],
  'ke': ['কে'],
  'bad': ['বাদ', 'খারাপ'],
};

// Common Banglish name variations
const nameVariations: { [key: string]: string[] } = {
  'rahim': ['রহিম', 'রাহিম'],
  'ramim': ['রহিম', 'রামিম'],
  'rohim': ['রহিম'],
  'karim': ['করিম', 'কারিম'],
  'korim': ['করিম'],
  'jamal': ['জামাল'],
  'kamal': ['কামাল'],
  'sumon': ['সুমন'],
  'shumon': ['সুমন'],
  'rony': ['রনি', 'রনী'],
  'roni': ['রনি'],
  'shafiq': ['শফিক', 'সফিক'],
  'sofiq': ['সফিক'],
  'milon': ['মিলন'],
  'milan': ['মিলন'],
  'arif': ['আরিফ'],
  'arief': ['আরিফ'],
  'hasan': ['হাসান'],
  'hassan': ['হাসান'],
  'ali': ['আলি', 'আলী'],
  'oly': ['আলি'],
  'mokbul': ['মকবুল'],
  'mokbol': ['মকবুল'],
  'babul': ['বাবুল'],
  'babu': ['বাবু'],
  'raju': ['রাজু'],
  'razu': ['রাজু'],
  'moni': ['মনি'],
  'money': ['মনি'],
  'tuhin': ['তুহিন'],
  'tohin': ['তুহিন'],
  'robin': ['রবিন'],
  'robi': ['রবি'],
  'mamun': ['মামুন'],
  'momun': ['মামুন'],
  'sakib': ['সাকিব'],
  'shakib': ['সাকিব'],
};

// Convert Banglish text to include Bangla equivalents
function expandBanglish(text: string): string {
  let expanded = text.toLowerCase();

  // Replace Banglish keywords with Bangla equivalents
  for (const [banglish, banglaList] of Object.entries(banglishToBangla)) {
    const regex = new RegExp(`\\b${banglish}\\b`, 'gi');
    if (regex.test(expanded)) {
      // Add the Bangla equivalent alongside
      expanded = expanded.replace(regex, `${banglish} ${banglaList[0]}`);
    }
  }

  return expanded;
}

// Find closest matching customer name using fuzzy matching
function findClosestCustomerName(inputName: string, customers: string[]): string | null {
  if (!customers || customers.length === 0) return null;

  const normalizedInput = inputName.toLowerCase().trim();

  // First, check for exact match (case insensitive)
  const exactMatch = customers.find(c => c.toLowerCase() === normalizedInput);
  if (exactMatch) return exactMatch;

  // Check if input is a Banglish name variant
  for (const [banglish, banglaVariants] of Object.entries(nameVariations)) {
    if (normalizedInput.includes(banglish)) {
      for (const banglaName of banglaVariants) {
        const match = customers.find(c =>
          c.toLowerCase().includes(banglaName.toLowerCase())
        );
        if (match) return match;
      }
    }
  }

  // Check if any Bangla name variant matches customers
  for (const [banglish, banglaVariants] of Object.entries(nameVariations)) {
    if (normalizedInput.includes(banglish)) {
      for (const variant of banglaVariants) {
        const match = customers.find(c =>
          c.toLowerCase() === variant.toLowerCase()
        );
        if (match) return match;
      }
    }
  }

  // Fuzzy match: find customer whose name contains the input or vice versa
  const partialMatch = customers.find(c =>
    c.toLowerCase().includes(normalizedInput) ||
    normalizedInput.includes(c.toLowerCase())
  );
  if (partialMatch) return partialMatch;

  // Levenshtein distance for closest match
  let bestMatch: string | null = null;
  let bestDistance = Infinity;

  for (const customer of customers) {
    const distance = levenshteinDistance(normalizedInput, customer.toLowerCase());
    // Only accept if distance is reasonable (less than half the string length)
    if (distance < bestDistance && distance <= Math.max(normalizedInput.length, customer.length) / 2) {
      bestDistance = distance;
      bestMatch = customer;
    }
  }

  return bestMatch;
}

// Levenshtein distance algorithm for fuzzy matching
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// Convert Bangla numerals to Arabic numerals
function convertBanglaToArabicNumerals(text: string): string {
  const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  let result = text;
  banglaDigits.forEach((bangla, index) => {
    result = result.replace(new RegExp(bangla, 'g'), index.toString());
  });
  return result;
}

// Parse Bangla number words and calculate total amount
// Also handles "plus" separated numbers like "18 plus 55 plus 30"
function parseAmountFromText(text: string): number | null {
  const converted = convertBanglaToArabicNumerals(text.toLowerCase());

  // Check for "plus" separated numbers pattern
  // Handles: "18 plus 55", "18 plus 55 plus", "18 plus 55 plus 30 plus"
  const plusPattern = /(\d+)\s*(?:plus|প্লাস|যোগ)\s*/gi;
  const plusMatches = converted.match(plusPattern);

  if (plusMatches && plusMatches.length > 0) {
    let total = 0;
    // Extract all numbers before "plus"
    const allNumbers = converted.match(/(\d+)\s*(?:plus|প্লাস|যোগ)/gi);
    if (allNumbers) {
      for (const match of allNumbers) {
        const num = parseInt(match.replace(/[^\d]/g, ''), 10);
        if (!isNaN(num)) {
          total += num;
        }
      }
    }
    if (total > 0) {
      return total;
    }
  }

  // Bangla number word mappings
  const numberWords: { [key: string]: number } = {
    // Basic numbers
    'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5,
    'ছয়': 6, 'সাত': 7, 'আট': 8, 'নয়': 9, 'দশ': 10,
    'এগারো': 11, 'বারো': 12, 'তেরো': 13, 'চৌদ্দ': 14, 'পনেরো': 15,
    'ষোল': 16, 'সতেরো': 17, 'আঠারো': 18, 'উনিশ': 19, 'বিশ': 20,
    'একুশ': 21, 'বাইশ': 22, 'তেইশ': 23, 'চব্বিশ': 24, 'পঁচিশ': 25,
    'ছাব্বিশ': 26, 'সাতাশ': 27, 'আঠাশ': 28, 'উনত্রিশ': 29, 'ত্রিশ': 30,
    'পঁয়ত্রিশ': 35, 'চল্লিশ': 40, 'পঁয়তাল্লিশ': 45, 'পঞ্চাশ': 50,
    'পঁচান্ন': 55, 'ষাট': 60, 'পঁয়ষট্টি': 65, 'সত্তর': 70,
    'পঁচাত্তর': 75, 'আশি': 80, 'পঁচাশি': 85, 'নব্বই': 90,
    'পঁচানব্বই': 95, 'একশ': 100, 'একশত': 100,
    // Common compound numbers
    'দেড়শ': 150, 'দেড়শত': 150, 'দুইশ': 200, 'দুশো': 200,
    'আড়াইশ': 250, 'তিনশ': 300, 'তিনশো': 300, 'চারশ': 400, 'চারশো': 400,
    'পাঁচশ': 500, 'পাঁচশো': 500, 'পাঁচশত': 500,
    'ছয়শ': 600, 'ছয়শো': 600, 'সাতশ': 700, 'সাতশো': 700,
    'আটশ': 800, 'আটশো': 800, 'নয়শ': 900, 'নয়শো': 900,
    'হাজার': 1000, 'লক্ষ': 100000, 'লাখ': 100000,
  };

  // Multiplier words
  const multipliers: { [key: string]: number } = {
    'শত': 100, 'শো': 100, 'হাজার': 1000, 'লক্ষ': 100000, 'লাখ': 100000,
  };

  let totalAmount = 0;
  let currentNumber = 0;
  let foundNumber = false;

  // First, try to find direct number patterns like "500 টাকা" or "৫০০"
  // Handle patterns like "500 শত" = 50000, "5 হাজার" = 5000
  const numberWithMultiplier = converted.match(/(\d+)\s*(শত|শো|হাজার|লক্ষ|লাখ)/i);
  if (numberWithMultiplier) {
    const num = parseInt(numberWithMultiplier[1], 10);
    const mult = multipliers[numberWithMultiplier[2].toLowerCase()] || 1;
    return num * mult;
  }

  // Handle simple number like "500" or "৫০০"
  const simpleNumber = converted.match(/(\d+)/g);
  if (simpleNumber && simpleNumber.length > 0) {
    // Take the largest number found (most likely the amount)
    const numbers = simpleNumber.map(n => parseInt(n, 10));
    const maxNumber = Math.max(...numbers);
    if (maxNumber > 0) {
      return maxNumber;
    }
  }

  // Try to parse Bangla word numbers
  const words = text.toLowerCase().split(/\s+/);

  for (const word of words) {
    // Check for multipliers
    if (multipliers[word]) {
      if (currentNumber > 0) {
        totalAmount += currentNumber * multipliers[word];
        currentNumber = 0;
      } else if (totalAmount > 0) {
        totalAmount *= multipliers[word];
      } else {
        // "শত" alone might mean 100
        currentNumber = multipliers[word];
      }
      foundNumber = true;
    }
    // Check for number words
    else if (numberWords[word]) {
      currentNumber += numberWords[word];
      foundNumber = true;
    }
  }

  // Add any remaining number
  totalAmount += currentNumber;

  return foundNumber && totalAmount > 0 ? totalAmount : null;
}

// Extract name - remove common words, numbers, and multipliers
function extractName(text: string, wordsToRemove: string[]): string {
  let name = convertBanglaToArabicNumerals(text.toLowerCase());

  // Remove numbers
  name = name.replace(/\d+/g, '');

  // Remove multiplier words
  const multiplierWords = ['শত', 'শো', 'হাজার', 'লক্ষ', 'লাখ'];
  for (const word of multiplierWords) {
    name = name.replace(new RegExp(word, 'gi'), '');
  }

  // Remove common words
  for (const word of wordsToRemove) {
    name = name.replace(new RegExp(word, 'gi'), '');
  }

  // Remove extra spaces and trim
  return name.replace(/\s+/g, ' ').trim();
}

// Check if text contains any of the keywords
function containsAny(text: string, keywords: string[]): boolean {
  const lowerText = text.toLowerCase();
  return keywords.some(keyword => lowerText.includes(keyword.toLowerCase()));
}

export function useVoiceCommands(): UseVoiceCommandsReturn {
  const parseCommand = useCallback((transcript: string, customers?: string[]): VoiceCommand => {
    const originalText = transcript.trim();
    // Expand Banglish to include Bangla equivalents for better matching
    const expandedText = expandBanglish(originalText);
    const text = expandedText.toLowerCase();

    // Words to remove when extracting customer name
    const commonRemoveWords = [
      'যোগ', 'করো', 'করুন', 'কর', 'যুক্ত', 'লেখ', 'লেখো', 'লিখ', 'লিখো',
      'দে', 'দাও', 'দিন', 'বিল', 'টাকা', 'টাকার', 'ধার', 'বাকি', 'খাতায়',
      'নামে', 'জন্য', 'এর', 'র', 'ের', 'add', 'bill', 'for', 'to', 'of',
      'the', 'a', 'an', 'plus', 'প্লাস'
    ];

    // =====================
    // MARK PAID PATTERNS (পরিশোধ) - Check first to avoid confusion
    // =====================
    const paidKeywords = [
      'পরিশোধ', 'শোধ', 'দিয়েছে', 'দিয়ে', 'দিছে', 'পেইড', 'পেড', 'ক্লিয়ার',
      'মিটিয়ে', 'মিটিয়েছে', 'মিটাও', 'paid', 'clear', 'payment', 'done'
    ];

    if (containsAny(text, paidKeywords)) {
      const paidRemoveWords = [
        ...commonRemoveWords,
        'পরিশোধ', 'করেছে', 'করছে', 'শোধ', 'হয়েছে', 'হয়ে', 'গেছে', 'দিয়েছে',
        'দিয়ে', 'দিছে', 'দিয়েছেন', 'পেইড', 'পেড', 'ক্লিয়ার', 'মিটিয়ে',
        'মিটিয়েছে', 'মিটাও', 'has', 'is', 'mark', 'as', 'payment', 'done',
        'paid', 'pay', 'porishod', 'porishodh', 'diyeche', 'diche', 'koreche', 'korche'
      ];

      const rawName = extractName(text, paidRemoveWords);
      if (rawName) {
        // Try fuzzy matching with existing customers
        const matchedName = customers ? findClosestCustomerName(rawName, customers) : rawName;
        return {
          type: 'mark-paid',
          customerName: matchedName || rawName,
        };
      }
    }

    // =====================
    // CHECK DUE PATTERNS (বাকি দেখা)
    // =====================
    const checkKeywords = [
      'বাকি', 'দেনা', 'দেখাও', 'দেখান', 'হিসাব', 'কত', 'চেক', 'দেখি',
      'জানাও', 'বল', 'বলো', 'check', 'due', 'owe', 'balance', 'how much'
    ];

    // Only trigger check-due if no amount is present
    const hasAmount = parseAmountFromText(text) !== null;

    if (containsAny(text, checkKeywords) && !hasAmount) {
      const checkRemoveWords = [
        ...commonRemoveWords,
        'বাকি', 'দেনা', 'দেখাও', 'দেখান', 'দেখো', 'দেখ', 'হিসাব', 'কত',
        'চেক', 'দেখি', 'জানাও', 'বল', 'বলো', 'আছে', 'রয়েছে',
        'check', 'due', 'owe', 'owes', 'balance', 'how', 'much', 'does', 'what', "'s",
        'baki', 'baaki', 'koto', 'kto', 'dekho', 'dekhao', 'hisab'
      ];

      const rawName = extractName(text, checkRemoveWords);
      if (rawName) {
        // Try fuzzy matching with existing customers
        const matchedName = customers ? findClosestCustomerName(rawName, customers) : rawName;
        return {
          type: 'check-due',
          customerName: matchedName || rawName,
        };
      }
    }

    // =====================
    // ADD BILL - Default action if amount found
    // =====================
    const amount = parseAmountFromText(text);
    if (amount && amount > 0) {
      const addRemoveWords = [
        ...commonRemoveWords,
        'add', 'jog', 'likho', 'lekho', 'taka', 'tk', 'dhar'
      ];
      const rawName = extractName(text, addRemoveWords);
      if (rawName) {
        // Try fuzzy matching with existing customers (for add-bill, we also allow new names)
        const matchedName = customers ? findClosestCustomerName(rawName, customers) : null;
        return {
          type: 'add-bill',
          amount,
          customerName: matchedName || rawName,
        };
      }
    }

    return { type: 'unknown' };
  }, []);

  return { parseCommand };
}
