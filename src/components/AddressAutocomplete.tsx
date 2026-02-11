'use client'

import { useEffect, useRef, useState } from 'react'

interface AddressAutocompleteProps {
    value: string
    onChange: (address: string) => void
    placeholder?: string
    className?: string
    required?: boolean
}

interface AddressSuggestion {
    place_id: string
    description: string
}

export default function AddressAutocomplete({
    value,
    onChange,
    placeholder = "Enter your address",
    className = "",
    required = false
}: AddressAutocompleteProps) {
    const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [showSuggestions, setShowSuggestions] = useState(false)
    const debounceRef = useRef<NodeJS.Timeout>()
    const inputRef = useRef<HTMLInputElement>(null)

    // Simple address suggestions - in production, you'd use Google Places API
    const mockAddressSuggestions = [
        "123 Main Street, New York, NY 10001",
        "456 Oak Avenue, Los Angeles, CA 90210",
        "789 Pine Road, Chicago, IL 60601",
        "321 Elm Street, Houston, TX 77001",
        "654 Maple Drive, Phoenix, AZ 85001",
        "987 Cedar Lane, Philadelphia, PA 19101",
        "147 Birch Boulevard, San Antonio, TX 78201",
        "258 Spruce Street, San Diego, CA 92101",
        "369 Willow Way, Dallas, TX 75201",
        "741 Ash Avenue, San Jose, CA 95101"
    ]

    const searchAddresses = async (query: string) => {
        if (query.length < 3) {
            setSuggestions([])
            return
        }

        setIsLoading(true)

        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 300))

        // Filter mock suggestions based on query
        const filtered = mockAddressSuggestions
            .filter(address =>
                address.toLowerCase().includes(query.toLowerCase())
            )
            .slice(0, 5)
            .map((address, index) => ({
                place_id: `place_${index}`,
                description: address
            }))

        setSuggestions(filtered)
        setIsLoading(false)
        setShowSuggestions(true)
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value
        onChange(newValue)

        // Clear existing debounce
        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        // Debounce the search
        debounceRef.current = setTimeout(() => {
            searchAddresses(newValue)
        }, 300)
    }

    const handleSuggestionClick = (suggestion: AddressSuggestion) => {
        onChange(suggestion.description)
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
                type="text"
                value={value}
                onChange={handleInputChange}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
                placeholder={placeholder}
                required={required}
                className={`${className} ${isLoading ? 'pr-10' : ''}`}
                autoComplete="street-address"
            />

            {isLoading && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600"></div>
                </div>
            )}

            {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                    {suggestions.map((suggestion) => (
                        <button
                            key={suggestion.place_id}
                            type="button"
                            className="w-full px-4 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none border-b border-gray-100 last:border-b-0"
                            onClick={() => handleSuggestionClick(suggestion)}
                        >
                            <div className="flex items-center">
                                <svg className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span className="text-sm text-gray-900 truncate">{suggestion.description}</span>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {showSuggestions && suggestions.length === 0 && value.length >= 3 && !isLoading && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                    <div className="px-4 py-2 text-sm text-gray-500">
                        No addresses found. Please type your full address.
                    </div>
                </div>
            )}
        </div>
    )
}
