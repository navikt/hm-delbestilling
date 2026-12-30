package main

import (
	"os"

	"github.com/navikt/hotbff"
	"github.com/navikt/hotbff/decorator"
	"github.com/navikt/hotbff/proxy"
	"github.com/navikt/hotbff/texas"
)

var (
	useMSW             = os.Getenv("USE_MSW") == "true"
	idp                = texas.IDPorten
	logoutWarning bool = true
)

func init() {
	if useMSW {
		idp = nil
	}
}

func main() {
	apiURL := os.Getenv("API_URL")
	opts := &hotbff.Options{
		BasePath: "/hjelpemidler/delbestilling/",
		RootDir:  "dist",
		DecoratorOpts: &decorator.Options{
			Context:       "samarbeidspartner",
			LogoutWarning: &logoutWarning,
		},
		Proxy: proxy.Map{
			"/api/": &proxy.Options{
				Target:      apiURL,
				StripPrefix: false,
				IDPTarget:   os.Getenv("DELBESTILLING_API_AUDIENCE"),
			},
			"/public/api/hjelpemidler/": &proxy.Options{
				Target:      apiURL + "/api/hjelpemidler/",
				StripPrefix: true,
			},
			"/roller-api/": &proxy.Options{
				Target:      os.Getenv("ROLLER_URL"),
				StripPrefix: true,
				IDPTarget:   os.Getenv("ROLLER_AUDIENCE"),
			},
		},
		IDP:         idp,
		EnvKeys:     []string{},
		PublicPaths: []string{"/"},
	}
	if useMSW {
		// Oppslagene MSW-mockene i dev-ekstern sender videre til API-et
		for _, path := range []string{
			"/api/oppslag-ekstern-dev-deler",
			"/api/oppslag-ekstern-dev-hjelpemiddel",
			"/api/oppslag-ekstern-dev-del",
		} {
			opts.Proxy["/public"+path] = &proxy.Options{
				Target:      apiURL + path,
				StripPrefix: true,
			}
		}
	}
	hotbff.Start(nil, opts)
}
