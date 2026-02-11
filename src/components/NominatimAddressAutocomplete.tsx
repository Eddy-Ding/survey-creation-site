'use client'

import React, { useEffect, useRef, useState } from 'react'

interface NominatimAddressAutocompleteProps {
    value: string
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    name: string
    id: string
    required?: boolean
    placeholder?: string
    className?: string
}

interface NominatimResult {
    place_id: number
    licence: string
    osm_type: string
    osm_id: number
    boundingbox: string[]
    lat: string
    lon: string
    display_name: string
    class: string
    type: string
    importance: number
}

export default function NominatimAddressAutocomplete({
    value,
    onChange,
    name,
    id,
    required = false,
    placeholder = "Enter your address",
    className = ""
}: NominatimAddressAutocompleteProps) {
    const [suggestions, setSuggestions] = useState<NominatimResult[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [showSuggestions, setShowSuggestions] = useState(false)
    const debounceRef = useRef<NodeJS.Timeout>()
    const inputRef = useRef<HTMLInputElement>(null)

    const searchAddresses = async (query: string) => {
        if (query.length < 3) {
            setSuggestions([])
            setShowSuggestions(false)
            return
        }

        setIsLoading(true)

        try {
            // Using Nominatim API for address search
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?` +
                new URLSearchParams({
                    q: query,
                    format: 'json',
                    addressdetails: '1',
                    limit: '5',
                    countrycodes: 'us', // Restrict to US addresses
                    'accept-language': 'en'
                }),
                {
                    headers: {
                        'User-Agent': 'Survey-App/1.0' // Required by Nominatim
                    }
                }
            )

            if (response.ok) {
                const results: NominatimResult[] = await response.json()
                setSuggestions(results)
                setShowSuggestions(results.length > 0)
            } else {
                console.error('Nominatim API error:', response.status)
                setSuggestions([])
                setShowSuggestions(false)
            }
        } catch (error) {
            console.error('Error fetching addresses:', error)
            setSuggestions([])
            setShowSuggestions(false)
        } finally {
            setIsLoading(false)
        }
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = e.target.value
        onChange(e) // Call the parent's onChange

        // Clear existing debounce
        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        // Debounce the search to avoid too many API calls
        debounceRef.current = setTimeout(() => {
            searchAddresses(inputValue)
        }, 300)
    }

    const handleSuggestionClick = (suggestion: NominatimResult) => {
        // Create a synthetic event to maintain compatibility with the form
        const syntheticEvent = {
            target: {
                name,
                value: suggestion.display_name
            }
        } as React.ChangeEvent<HTMLInputElement>

        onChange(syntheticEvent)
        setSuggestions([])
        setShowSuggestions(false)
        inputRef.current?.blur()
    }

    const handleInputBlur = () => {
        // Delay hiding suggestions to allow for clicks
        setTimeout(() => {
            setShowSuggestions(false)
        }, 200)
    }

    const handleInputFocus = () => {
        if (suggestions.length > 0) {
            setShowSuggestions(true)
        }
    }

    useEffect(() => {
        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current)
            }
        }
    }, [])

    return (
        <div className="relative">
            <input
                ref={inputRef}
                id={id}
                name={name}
                type="text"
                required={required}
                value={value}
                onChange={handleInputChange}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
                placeholder={placeholder}
                className={`${className} ${isLoading ? 'pr-10' : ''}`}
                autoComplete="street-address"
            />

            {isLoading && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600"></div>
                </div>
            )}

            {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-xl max-h-60 overflow-auto">
                    {suggestions.map((suggestion) => (
                        <button
                            key={suggestion.place_id}
                            type="button"
                            className="w-full px-4 py-2 text-left hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none border-b border-gray-100 last:border-b-0 transition-colors duration-150"
                            onMouseDown={(e) => e.preventDefault()} // Prevent blur
                            onClick={() => handleSuggestionClick(suggestion)}
                        >
                            <div className="flex items-start">
                                <svg className="w-4 h-4 text-gray-400 mr-2 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-gray-900 truncate">{suggestion.display_name}</p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {suggestion.type.charAt(0).toUpperCase() + suggestion.type.slice(1)} • OpenStreetMap
                                    </p>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {showSuggestions && suggestions.length === 0 && value.length >= 3 && !isLoading && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-xl">
                    <div className="px-4 py-2 text-sm text-gray-500">
                        No addresses found. Please try a different search term.
                    </div>
                </div>
            )}
        </div>
    )
}
