insert into surveys (name, survey_type, config_json)
values
(
  'NPS padrão',
  'NPS',
  jsonb_build_object(
    'intro', 'De 0 a 10, o quanto você recomendaria nossa empresa?',
    'questions', jsonb_build_array(
      jsonb_build_object('id','score','type','scale','min',0,'max',10),
      jsonb_build_object('id','reasons','type','checkbox','when','score<=6','options',jsonb_build_array('Atendimento','Produto','Preço','Suporte')),
      jsonb_build_object('id','comment','type','textarea','when','score<=6'),
      jsonb_build_object('id','testimonial_consent','type','boolean','when','score>=9')
    )
  )
),
(
  'CSAT padrão',
  'CSAT',
  jsonb_build_object(
    'intro', 'De 1 a 5, qual seu nível de satisfação com o atendimento?',
    'questions', jsonb_build_array(
      jsonb_build_object('id','score','type','scale','min',1,'max',5),
      jsonb_build_object('id','reasons','type','checkbox','when','score<=3','options',jsonb_build_array('Tempo de resposta','Resolução','Comunicação','Outro')),
      jsonb_build_object('id','comment','type','textarea','when','score<=3')
    )
  )
)
on conflict do nothing;
