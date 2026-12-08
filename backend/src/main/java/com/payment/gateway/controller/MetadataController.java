package com.payment.gateway.controller;

import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/events-api/api")
public class MetadataController {


    private static final List<Map<String, Object>> CATEGORIES = List.of(
            Map.of("id", "workshops", "slug", "workshops", "name", "Workshops", "shortName", "Workshops", "icon", "Sparkles", "badgeColor", "bg-amber-100 text-amber-800 border-amber-200"),
            Map.of("id", "music-shows", "slug", "music-shows", "name", "Music Shows", "shortName", "Music", "icon", "Music", "badgeColor", "bg-rose-100 text-rose-800 border-rose-200"),
            Map.of("id", "comedy-shows", "slug", "comedy-shows", "name", "Comedy Shows", "shortName", "Comedy", "icon", "Smile", "badgeColor", "bg-yellow-100 text-yellow-800 border-yellow-200"),
            Map.of("id", "kids", "slug", "kids", "name", "Kids", "shortName", "Kids", "icon", "Baby", "badgeColor", "bg-emerald-100 text-emerald-800 border-emerald-200"),
            Map.of("id", "performances", "slug", "performances", "name", "Performances", "shortName", "Theatre & Stage", "icon", "Drama", "badgeColor", "bg-purple-100 text-purple-800 border-purple-200"),
            Map.of("id", "meetups", "slug", "meetups", "name", "Meetups", "shortName", "Meetups", "icon", "Users", "badgeColor", "bg-blue-100 text-blue-800 border-blue-200"),
            Map.of("id", "conferences", "slug", "conferences", "name", "Conferences", "shortName", "Conferences", "icon", "Briefcase", "badgeColor", "bg-indigo-100 text-indigo-800 border-indigo-200"),
            Map.of("id", "exhibitions", "slug", "exhibitions", "name", "Exhibitions", "shortName", "Exhibitions", "icon", "Palette", "badgeColor", "bg-teal-100 text-teal-800 border-teal-200"),
            Map.of("id", "parties", "slug", "parties", "name", "Parties", "shortName", "Parties & Nightlife", "icon", "PartyPopper", "badgeColor", "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200"),
            Map.of("id", "screening", "slug", "screening", "name", "Screening", "shortName", "Screenings", "icon", "Film", "badgeColor", "bg-sky-100 text-sky-800 border-sky-200"),
            Map.of("id", "spirituality", "slug", "spirituality", "name", "Spirituality", "shortName", "Spirituality", "icon", "Compass", "badgeColor", "bg-orange-100 text-orange-800 border-orange-200"),
            Map.of("id", "talks", "slug", "talks", "name", "Talks", "shortName", "Talks", "icon", "Mic", "badgeColor", "bg-cyan-100 text-cyan-800 border-cyan-200"),
            Map.of("id", "festivals", "slug", "festivals", "name", "Festivals", "shortName", "Festivals", "icon", "Flame", "badgeColor", "bg-pink-100 text-pink-800 border-pink-200"),
            Map.of("id", "short-films", "slug", "short-films", "name", "Short Films", "shortName", "Short Films", "icon", "Film", "badgeColor", "bg-violet-100 text-violet-800 border-violet-200")
    );

    private static final List<Map<String, Object>> CITIES = List.of(
            Map.of("id", "hyderabad", "name", "Hyderabad", "slug", "hyderabad", "isPopular", true, "tagline", "City of Pearls & Tech Hub", "landmark", "Charminar & HITEC City"),
            Map.of("id", "mumbai", "name", "Mumbai", "slug", "mumbai", "isPopular", true, "tagline", "City of Dreams", "landmark", "Gateway of India"),
            Map.of("id", "bengaluru", "name", "Bengaluru", "slug", "bengaluru", "isPopular", true, "tagline", "Silicon Valley of India", "landmark", "MG Road & Indiranagar"),
            Map.of("id", "delhi-ncr", "name", "Delhi-NCR", "slug", "delhi-ncr", "isPopular", true, "tagline", "Capital Heart & Culture", "landmark", "India Gate & CyberHub"),
            Map.of("id", "chennai", "name", "Chennai", "slug", "chennai", "isPopular", true, "tagline", "Cultural Hub of the South", "landmark", "Marina Beach"),
            Map.of("id", "pune", "name", "Pune", "slug", "pune", "isPopular", true, "tagline", "Oxford of the East", "landmark", "Koregaon Park & FC Road"),
            Map.of("id", "kolkata", "name", "Kolkata", "slug", "kolkata", "isPopular", true, "tagline", "City of Joy", "landmark", "Victoria Memorial"),
            Map.of("id", "ahmedabad", "name", "Ahmedabad", "slug", "ahmedabad", "isPopular", false, "tagline", "Heritage & Entrepreneurship", "landmark", "Sabarmati Riverfront"),
            Map.of("id", "jaipur", "name", "Jaipur", "slug", "jaipur", "isPopular", false, "tagline", "The Pink City", "landmark", "Hawa Mahal"),
            Map.of("id", "kochi", "name", "Kochi", "slug", "kochi", "isPopular", false, "tagline", "Queen of the Arabian Sea", "landmark", "Fort Kochi"),
            Map.of("id", "goa", "name", "Goa", "slug", "goa", "isPopular", true, "tagline", "Sun, Sand & Celebrations", "landmark", "Panaji & Vagator"),
            Map.of("id", "chandigarh", "name", "Chandigarh", "slug", "chandigarh", "isPopular", false, "tagline", "The City Beautiful", "landmark", "Sukhna Lake")
    );

    @GetMapping("/categories")
    public ResponseEntity<List<Map<String, Object>>> getCategories() {
        return ResponseEntity.ok(CATEGORIES);
    }

    @GetMapping("/cities")
    public ResponseEntity<List<Map<String, Object>>> getCities() {
        return ResponseEntity.ok(CITIES);
    }
}
