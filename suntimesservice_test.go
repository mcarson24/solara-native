package main

import (
	"fmt"
	"io"
	"net/http"
	"net/url"
	"reflect"
	"strings"
	"testing"
)

type sunTimesRoundTripFunc func(*http.Request) (*http.Response, error)

func (f sunTimesRoundTripFunc) RoundTrip(request *http.Request) (*http.Response, error) {
	return f(request)
}

func stubSunTimesResponse(t *testing.T, body string, checkRequest func(*http.Request)) {
	t.Helper()
	previousClient := sunTimesHTTPClient
	t.Cleanup(func() { sunTimesHTTPClient = previousClient })
	sunTimesHTTPClient = &http.Client{
		Transport: sunTimesRoundTripFunc(func(request *http.Request) (*http.Response, error) {
			checkRequest(request)
			return &http.Response{
				StatusCode: http.StatusOK,
				Header:     make(http.Header),
				Body:       io.NopCloser(strings.NewReader(body)),
			}, nil
		}),
	}
}

func TestSunTimesRequestLocation(t *testing.T) {
	wellington := solarLocation{
		latitude: -41.2865, longitude: 174.7762, timezone: "Pacific/Auckland",
	}
	tests := []struct {
		name      string
		location  *solarLocation
		dateRange bool
		latitude  string
		longitude string
		timezone  string
		offset    string
	}{
		{"Philadelphia day", nil, false, "39.9526", "-75.16517", "America/New_York", "-05:00"},
		{"Philadelphia range", nil, true, "39.9526", "-75.16517", "America/New_York", "-05:00"},
		{"custom day", &wellington, false, "-41.2865", "174.7762", "Pacific/Auckland", "+13:00"},
		{"custom range", &wellington, true, "-41.2865", "174.7762", "Pacific/Auckland", "+13:00"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			want := SunTimeData{
				Sunrise: "2027-01-01T07:00:00" + tt.offset,
				Sunset:  "2027-01-01T17:00:00" + tt.offset,
			}
			body := fmt.Sprintf(`{"date":"2027-01-01","sunrise":%q,"sunset":%q}`, want.Sunrise, want.Sunset)
			wantQuery := url.Values{
				"lat": {tt.latitude},
				"lng": {tt.longitude},
				"tz":  {tt.timezone},
			}
			if tt.dateRange {
				wantQuery.Set("date_start", "2027-01-01")
				wantQuery.Set("date_end", "2027-01-02")
				body = `{"days":[` + body + `,{"date":"2027-01-02","sunrise":null,"sunset":null}]}`
			} else {
				wantQuery.Set("date", "2027-01-01")
			}
			requests := 0
			stubSunTimesResponse(t, body, func(request *http.Request) {
				requests++
				if request.Method != http.MethodGet || request.URL.Scheme != "https" ||
					request.URL.Host != "api.sunrise-sunset.org" || request.URL.Path != "/v2" {
					t.Errorf("unexpected request: %s %s", request.Method, request.URL)
				}
				if got := request.URL.Query(); !reflect.DeepEqual(got, wantQuery) {
					t.Errorf("query = %v, want %v", got, wantQuery)
				}
			})

			service := &SunTimesService{}
			var got SunTimeData
			var err error
			if tt.dateRange {
				var days map[string]SunTimeData
				if tt.location == nil {
					days, err = service.SunTimesBetween("2027-01-01", "2027-01-02")
				} else {
					days, err = service.sunTimesBetween("2027-01-01", "2027-01-02", *tt.location)
				}
				if len(days) != 1 {
					t.Errorf("expected one day with solar events, got %v", days)
				}
				got = days["2027-01-01"]
			} else if tt.location == nil {
				got, err = service.SunTimesOn("2027-01-01")
			} else {
				got, err = service.sunTimesOn("2027-01-01", *tt.location)
			}
			if err != nil {
				t.Fatal(err)
			}
			if got != want {
				t.Errorf("sun times = %+v, want %+v", got, want)
			}
			if requests != 1 {
				t.Errorf("requests = %d, want 1", requests)
			}
		})
	}
}

func TestSunTimesRejectInvalidDatesBeforeRequest(t *testing.T) {
	stubSunTimesResponse(t, `{}`, func(request *http.Request) {
		t.Fatalf("unexpected HTTP request for invalid dates: %s", request.URL)
	})
	service := &SunTimesService{}
	if _, err := service.SunTimesOn("invalid"); err == nil {
		t.Error("expected invalid date error")
	}
	for _, dates := range [][2]string{
		{"invalid", "2027-01-01"},
		{"2027-01-01", "invalid"},
		{"2027-01-02", "2027-01-01"},
		{"2027-01-01", "2028-01-02"},
	} {
		if _, err := service.SunTimesBetween(dates[0], dates[1]); err == nil {
			t.Errorf("expected date range error for %v", dates)
		}
	}
}
