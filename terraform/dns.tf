################################################################################
# Route53 Hosted Zone + Records
################################################################################

module "route53" {
  source  = "terraform-aws-modules/route53/aws"
  version = "~> 6.0"

  name    = local.domain_name
  comment = "Managed by Terraform"

  # Each key is "<name> <type>", with an empty name for the apex. The key is part
  # of the resource address, so changing one replaces that record.
  records = {
    # Apex A → CloudFront
    " A" = {
      full_name = local.domain_name
      type      = "A"
      alias = {
        name                   = module.cloudfront.cloudfront_distribution_domain_name
        zone_id                = module.cloudfront.cloudfront_distribution_hosted_zone_id
        evaluate_target_health = false
      }
    }
    # Apex AAAA → CloudFront
    " AAAA" = {
      full_name = local.domain_name
      type      = "AAAA"
      alias = {
        name                   = module.cloudfront.cloudfront_distribution_domain_name
        zone_id                = module.cloudfront.cloudfront_distribution_hosted_zone_id
        evaluate_target_health = false
      }
    }
    # WWW → CloudFront
    "www CNAME" = {
      name    = "www"
      type    = "CNAME"
      ttl     = 3600
      records = [module.cloudfront.cloudfront_distribution_domain_name]
    }
    # MX
    " MX" = {
      full_name = local.domain_name
      type      = "MX"
      ttl       = 300
      records   = ["1 smtp.google.com"]
    }
    # Root TXT (SPF, verifications)
    " TXT" = {
      full_name = local.domain_name
      type      = "TXT"
      ttl       = 300
      records = [
        "keybase-site-verification=JztZiJilN0PzYVVznQTMrJpgFAucHTzCh4pClsaaEYU",
        "google-site-verification=oV1Ld2NHHV8sDrOs7D7yB0K87OiDESs-mN-QY_Yiwjc",
        "v=spf1 include:_spf.google.com ~all",
      ]
    }
    # DMARC. adkim=s (STRICT DKIM alignment): verified empirically that both
    # senders sign with d=agusgonzaleznic.com EXACTLY - Google with s=google,
    # SES with its Easy-DKIM selector - so strict costs nothing and stops a
    # subdomain-signed forgery from aligning.
    # aspf stays RELAXED deliberately: the SES MAIL FROM is the SUBDOMAIN
    # mail.agusgonzaleznic.com (ses.tf), which aligns under relaxed but NOT
    # under strict. Setting aspf=s here would silently throw away the SPF
    # alignment that the custom MAIL FROM exists to buy.
    "_dmarc TXT" = {
      name    = "_dmarc"
      type    = "TXT"
      ttl     = 300
      records = ["v=DMARC1; p=reject; rua=mailto:postmaster@agusgonzaleznic.com,mailto:dmarc@agusgonzaleznic.com; pct=100; adkim=s; aspf=r"]
    }
    # DKIM - default selector
    "default._domainkey TXT" = {
      name = "default._domainkey"
      type = "TXT"
      ttl  = 300
      records = [
        "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqlshAhDhUYp8p7/JHZo1YKmLXw/LGg5JshiF0FH67rBYfRcoqLskikW660n0/maHV5V+2xpVqmDH6PS5Rfl3mMVzH3TmLwn55+\"  \"YLpsu2uvtLjbcXvhn7RKmIbWG0T6AP9hSw0WusZDRXpLoMQvx10dr0Kh3i56FOeZY1Fs90yLA33Wa5gA/LDBdAN8zWTGU0TCjgaCwEoTpMIsI7Bdu9GzcVqtu3i0atlwRGRm5iHWoozFWW+b5C8WcanfOXF5PIQQ7m7T9HXU84EAmngnnXwVyqT8wtkMDEhdiM1Oviz2xZ7IsuVITDPkG31JoRG/zxY54ahBreeh+zhsl7sRddMwIDAQAB"
      ]
    }
    # DKIM - google selector
    "google._domainkey TXT" = {
      name = "google._domainkey"
      type = "TXT"
      ttl  = 300
      records = [
        "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqlshAhDhUYp8p7/JHZo1YKmLXw/LGg5JshiF0FH67rBYfRcoqLskikW660n0/maHV5V+2xpVqmDH6PS5Rfl3mMVzH3TmLwn55+\" \"YLpsu2uvtLjbcXvhn7RKmIbWG0T6AP9hSw0WusZDRXpLoMQvx10dr0Kh3i56FOeZY1Fs90yLA33Wa5gA/LDBdAN8zWTGU0TCjgaCwEoTpMIsI7Bdu9GzcVqtu3i0atlwRGRm5iHWoozFWW+b5C8WcanfOXF5PIQQ7m7T9HXU84EAmngnnXwVyqT8wtkMDEhdiM1Oviz2xZ7IsuVITDPkG31JoRG/zxY54ahBreeh+zhsl7sRddMwIDAQAB"
      ]
    }
    # SES custom MAIL FROM subdomain (ses.tf). Two records, BOTH scoped to the
    # subdomain and never the apex:
    #  - MX so SES can receive bounces/complaints for the envelope domain
    #  - SPF authorising SES for THIS SUBDOMAIN only. Note what this deliberately
    #    avoids: adding `include:amazonses.com` to the APEX SPF would authorise
    #    every Amazon SES customer to SPF-pass as agusgonzaleznic.com. Scoping it
    #    to mail.* gets SPF alignment (relaxed) with none of that blast radius.
    "mail MX" = {
      name    = "mail"
      type    = "MX"
      ttl     = 300
      records = ["10 feedback-smtp.us-east-1.amazonses.com"]
    }
    "mail TXT" = {
      name    = "mail"
      type    = "TXT"
      ttl     = 300
      records = ["v=spf1 include:amazonses.com ~all"]
    }
    # MTA-STS TXT
    "_mta-sts TXT" = {
      name    = "_mta-sts"
      type    = "TXT"
      ttl     = 300
      records = ["v=STSv1;id=1744722000;"]
    }
    # SMTP TLS reporting
    "_smtp._tls TXT" = {
      name    = "_smtp._tls"
      type    = "TXT"
      ttl     = 300
      records = ["v=TLSRPTv1;rua=mailto:smtp-tls-reports@agusgonzaleznic.com;"]
    }
    # MTA-STS CNAME
    "mta-sts CNAME" = {
      name    = "mta-sts"
      type    = "CNAME"
      ttl     = 300
      records = ["agusgonzaleznic.github.io"]
    }
    # CAA
    " CAA" = {
      full_name = local.domain_name
      type      = "CAA"
      ttl       = 300
      records = [
        "0 issue \"amazon.com\"",
        "0 issue \"amazontrust.com\"",
        "0 issue \"awstrust.com\"",
        "0 issue \"amazonaws.com\"",
        "0 issuewild \"amazon.com\"",
        "0 issue \"letsencrypt.org\"",
        "0 issuewild \"letsencrypt.org\"",
      ]
    }
  }
}

# Version 6 of the module holds the zone and its records together. These keep
# both in place instead of recreating them.
moved {
  from = module.route53.aws_route53_zone.this["agusgonzaleznic.com"]
  to   = module.route53.aws_route53_zone.this[0]
}

moved {
  from = module.route53_records.aws_route53_record.this
  to   = module.route53.aws_route53_record.this
}
