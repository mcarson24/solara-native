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