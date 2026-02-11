'use client'

import React, { useEffect, useRef, useState } from 'react'

interface GooglePlacesAutocompleteProps {
    value: string
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    name: string
    id: string
    required?: boolean
    placeholder?: string
    className?: string
}

declare global {
    interface Window {
        google: any
        initGooglePlaces: () => void
    }
}

export default function GooglePlacesAutocomplete({
    value,
    onChange,
    name,
    id,
    required = false,
    placeholder = "Enter your address",
    className = ""
}: GooglePlacesAutocompleteProps) {
    const inputRef = useRef<HTMLInputElement>(null)
    const autocompleteRef = useRef<any>(null)
    const [isLoaded, setIsLoaded] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY

        if (!apiKey) {
            setError('Google Places API key not configured')
            return
        }

        const initializeGooglePlaces = () => {
            if (window.google && window.google.maps && window.google.maps.places && inputRef.current) {
                try {
                    autocompleteRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
                        types: ['address'],
                        componentRestrictions: { country: 'us' },
                        fields: ['formatted_address', 'address_components', 'geometry']
                    })

                    autocompleteRef.current.addListener('place_changed', () => {
                        const place = autocompleteRef.current.getPlace()
                        if (place && place.formatted_address) {
                            const syntheticEvent = {
                                target: {
                                    name,
                                    value: place.formatted_address
                                }
                            } as React.ChangeEvent<HTMLInputElement>

                            onChange(syntheticEvent)
                        }
                    })

                    setIsLoaded(true)
                } catch (err) {
                    console.error('Error initializing Google Places:', err)
                    setError('Failed to initialize Google Places')
                }
            }
        }

        // Check if Google Maps is already loaded
        if (window.google && window.google.maps && window.google.maps.places) {
            initializeGooglePlaces()
        } else {
            // Load Google Maps script
            const script = document.createElement('script')
            script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initGooglePlaces`
            script.async = true
            script.defer = true

            window.initGooglePlaces = initializeGooglePlaces

            script.onerror = () => {
                setError('Failed to load Google Places API')
            }

            document.head.appendChild(script)

            return () => {
                document.head.removeChild(script)
                delete window.initGooglePlaces
            }
        }

        // Cleanup
        return () => {
            if (autocompleteRef.current && window.google && window.google.maps && window.google.maps.event) {
                window.google.maps.event.clearInstanceListeners(autocompleteRef.current)
            }
        }
    }, [name, onChange])

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange(e)
    }

    if (error) {
        return (
            <div>
                <input
                    ref={inputRef}
                    id={id}
                    name={name}
                    type="text"
                    required={required}
                    value={value}
                    onChange={handleInputChange}
                    className={className}
                    placeholder={placeholder}
                    autoComplete="street-address"
                />
                <p className="text-xs text-red-500 mt-1">{error} - Using fallback input</p>
            </div>
        )
    }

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
                className={className}
                placeholder={isLoaded ? "Start typing your address..." : "Loading address autocomplete..."}
                autoComplete="street-address"
                disabled={!isLoaded}
            />
            {!isLoaded && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600"></div>
                </div>
            )}
        </div>
    )
}
