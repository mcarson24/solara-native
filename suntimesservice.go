package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"time"
)

type SunTimesService struct {}

var sunTimesHTTPClient = func() *http.Client{
	transport := http.DefaultTransport.(*http.Transport).Clone()
	dialer := &net.Dialer{
		Timeout:	5 * time.Second,
		KeepAlive: 	30 * time.Second,
	}

	transport.DialContext = func(
		ctx context.Context,
		network, 
		address string,
	) (net.Conn, error) {
		return dialer.DialContext(ctx, "tcp4", address)
	}

	return &http.Client{
		Timeout: 	10 * time.Second,
		Transport: 	transport,
	}
}()

type SunTimeData struct {
	Sunrise 	string `json:"sunrise"`
	Sunset 		string `json:"sunset"`
}

// Query the Sunrise-Sunset API for data on a range of dates (Dec. - Mar. will grab all necessary data for year)
func (s *SunTimesService) SunTimesBetween(startDate, endDate string) (map[string]SunTimeData, error) {
	start, err := time.Parse(time.DateOnly, startDate)
	if err != nil {
		return nil, fmt.Errorf("invalid start date: %w", err)
	}
	end, err := time.Parse(time.DateOnly, endDate)
	if err != nil {
		return nil, fmt.Errorf("invalid end date: %w", err)
	}
	if end.Before(start) || end.Sub(start) > 365 * 24 * time.Hour {
		return nil, fmt.Errorf("date range must be at least 1, but not more than 366 days")
	}

	params := url.Values{
		"lat": 			{"39.95260"},
		"lng": 			{"-75.16517"},
		"date_start": 	{startDate},
		"date_end": 	{endDate},
	}

	response, err := sunTimesHTTPClient.Get("https://api.sunrise-sunset.org/v2?" + params.Encode())
	if err != nil {
		return nil, fmt.Errorf("fetch sun times: %w", err)
	}
	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("sunrise-sunset API returned %s", response.Status)
	}

	var result struct {
		Days []struct {
			Date	string		`json:"date"`
			Sunrise	*time.Time	`json:"sunrise"`
			Sunset	*time.Time	`json:"sunset"`
		} `json:"days"`
	}

	if err := json.NewDecoder(response.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("decode sun times: %w", err)
	}

	if len(result.Days) == 0 {
		return nil, fmt.Errorf("no sun times returned for requested range")
	}
	timesByDate := make(map[string]SunTimeData, len(result.Days))

	for _, day := range result.Days {
		if day.Sunrise == nil || day.Sunset == nil {
			continue
		}
		timesByDate[day.Date] = SunTimeData{
			Sunrise: day.Sunrise.Format(time.RFC3339),
			Sunset: day.Sunset.Format(time.RFC3339),
		}
	}
	return timesByDate, nil
}

// Query Sunrise-Sunset API for data about a specific date
func (s *SunTimesService) SunTimesOn(date string) (SunTimeData, error) {
	if _, err := time.Parse(time.DateOnly, date); err != nil {
		return SunTimeData{}, fmt.Errorf("invalid date: %w", err)
	}
	params := url.Values{
		"lat":			{"39.95260"},
		"lng":			{"-75.16517"},
		"date":			{date},
	}

	response, err := sunTimesHTTPClient.Get(
		"https://api.sunrise-sunset.org/v2?" + params.Encode(),
	)
	if err != nil {
		return SunTimeData{}, fmt.Errorf("fetch sunset time: %w", err)
	}

	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		return SunTimeData{}, fmt.Errorf("sunrise-sunset API returned %s", response.Status)
	}

	var result struct {
		Sunrise 	*string `json:"sunrise"`
		Sunset 		*string	`json:"sunset"`
	}

	if err := json.NewDecoder(response.Body).Decode(&result); err != nil {
		return SunTimeData{}, fmt.Errorf("decode sunrise/sunset: %w", err)
	}

	if result.Sunset == nil || result.Sunrise == nil {
		return SunTimeData{}, fmt.Errorf("sunrise or sunset not returned for %s", date)
	}

	if _, err := time.Parse(time.RFC3339, *result.Sunset); err != nil {
		return SunTimeData{}, fmt.Errorf("invalid sunset timestamp: %w", err)
	}

	if _, err := time.Parse(time.RFC3339, *result.Sunrise); err != nil {
		return SunTimeData{}, fmt.Errorf("invalid sunrise timestamp: %w", err)
	}

	return SunTimeData{Sunrise: *result.Sunrise, Sunset: *result.Sunset}, nil
}